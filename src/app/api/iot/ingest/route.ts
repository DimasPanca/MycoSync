import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { db } from '@/db'
import { kumbung, sensorData, actuatorStatus, actuatorCommands } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import {
  isSensorPayload,
  isActuatorStatusPayload,
  type HiveMQWebhookPayload,
} from '@/lib/iot-contract'
import { runAlertEngine } from '@/lib/alerts'

/**
 * POST /api/iot/ingest
 *
 * Receives MQTT messages forwarded by HiveMQ Cloud webhook.
 * Also accepts direct POST from edge devices as a fallback.
 *
 * Authentication: IOT_WEBHOOK_SECRET in X-Webhook-Secret header.
 *
 * Two supported topic patterns:
 *   mycosync/{orgId}/kumbung/{kumbungId}/sensors  → sensor reading
 *   mycosync/{orgId}/kumbung/{kumbungId}/status   → actuator status
 */
export async function POST(request: NextRequest) {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const secret = process.env.IOT_WEBHOOK_SECRET
  if (secret) {
    const incoming = request.headers.get('x-webhook-secret')
    if (incoming !== secret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // ── Detect format: HiveMQ webhook vs direct POST ──────────────────────────
  let topic: string
  let parsedPayload: unknown

  if (isHiveMQWebhook(body)) {
    // HiveMQ Cloud sends payload as base64-encoded string
    try {
      const decoded = Buffer.from(body.payload, 'base64').toString('utf-8')
      parsedPayload = JSON.parse(decoded)
      topic = body.topic
    } catch {
      return NextResponse.json({ error: 'Cannot decode HiveMQ payload' }, { status: 400 })
    }
  } else if (isDirectPost(body)) {
    // Edge device posts directly: { topic, ...payload }
    const { topic: t, ...rest } = body as { topic: string; [k: string]: unknown }
    topic = t
    parsedPayload = rest
  } else {
    return NextResponse.json({ error: 'Unrecognized payload format' }, { status: 400 })
  }

  // ── Parse topic: mycosync/{orgId}/kumbung/{kumbungId}/{type} ──────────────
  const topicMatch = topic.match(/^mycosync\/([^/]+)\/kumbung\/([^/]+)\/(sensors|status)$/)
  if (!topicMatch) {
    // Silently accept and ignore unknown topics (HiveMQ may send others)
    return NextResponse.json({ ok: true, ignored: true })
  }

  const [, orgId, deviceKumbungId, messageType] = topicMatch

  // ── Lookup kumbung by deviceId or kumbung id ──────────────────────────────
  // The topic's kumbungId segment may be either the DB UUID or the deviceId slug
  const kumbungRows = await db
    .select()
    .from(kumbung)
    .where(
      and(
        eq(kumbung.organizationId, orgId),
        eq(kumbung.deviceId, deviceKumbungId)
      )
    )
    .limit(1)

  const k = kumbungRows[0]
  if (!k) {
    return NextResponse.json({ error: 'Unknown device' }, { status: 404 })
  }

  // Update lastSeenAt + isOnline
  await db
    .update(kumbung)
    .set({ isOnline: true, lastSeenAt: new Date() })
    .where(eq(kumbung.id, k.id))

  // ── Handle sensor reading ─────────────────────────────────────────────────
  if (messageType === 'sensors') {
    if (!isSensorPayload(parsedPayload)) {
      return NextResponse.json({ error: 'Invalid sensor payload' }, { status: 400 })
    }

    await db.insert(sensorData).values({
      kumbungId: k.id,
      temperature: parsedPayload.temperature !== undefined ? String(parsedPayload.temperature) : null,
      humidity: parsedPayload.humidity !== undefined ? String(parsedPayload.humidity) : null,
      co2Ppm: parsedPayload.co2Ppm ?? null,
      moisture: parsedPayload.moisture !== undefined ? String(parsedPayload.moisture) : null,
      rawData: parsedPayload.raw ?? null,
      recordedAt: new Date(),
    })

    // Run alert engine in background (don't block response)
    runAlertEngine(k.id, orgId, parsedPayload).catch((err) =>
      console.error('[alert-engine]', err)
    )

    return NextResponse.json({ ok: true, type: 'sensor', kumbungId: k.id })
  }

  // ── Handle actuator status report ─────────────────────────────────────────
  if (messageType === 'status') {
    if (!isActuatorStatusPayload(parsedPayload)) {
      return NextResponse.json({ error: 'Invalid status payload' }, { status: 400 })
    }

    // Upsert actuator status
    const existingStatus = await db
      .select({ id: actuatorStatus.id })
      .from(actuatorStatus)
      .where(eq(actuatorStatus.kumbungId, k.id))
      .limit(1)

    if (existingStatus.length > 0) {
      await db
        .update(actuatorStatus)
        .set({
          fogger: parsedPayload.fogger,
          fan: parsedPayload.fan,
          exhaust: parsedPayload.exhaust,
          light: parsedPayload.light,
          updatedAt: new Date(),
        })
        .where(eq(actuatorStatus.kumbungId, k.id))
    } else {
      await db.insert(actuatorStatus).values({
        kumbungId: k.id,
        fogger: parsedPayload.fogger,
        fan: parsedPayload.fan,
        exhaust: parsedPayload.exhaust,
        light: parsedPayload.light,
      })
    }

    // If this is confirming a command, mark it executed
    if (parsedPayload.commandId) {
      await db
        .update(actuatorCommands)
        .set({ status: 'executed', executedAt: new Date() })
        .where(eq(actuatorCommands.id, parsedPayload.commandId))
    }

    return NextResponse.json({ ok: true, type: 'status', kumbungId: k.id })
  }

  return NextResponse.json({ ok: true })
}

function isHiveMQWebhook(v: unknown): v is HiveMQWebhookPayload {
  return (
    typeof v === 'object' &&
    v !== null &&
    'topic' in v &&
    'payload' in v &&
    typeof (v as HiveMQWebhookPayload).payload === 'string'
  )
}

function isDirectPost(v: unknown): v is { topic: string } {
  return typeof v === 'object' && v !== null && 'topic' in v && typeof (v as { topic: string }).topic === 'string'
}
