import type { NextRequest } from 'next/server'
import { db } from '@/db'
import { kumbung, sensorData, actuatorStatus, alerts as alertsTable } from '@/db/schema'
import { eq, and, isNull, desc } from 'drizzle-orm'
import { getSession } from '@/lib/session'
import type { SensorSSEEvent } from '@/lib/iot-contract'

type Params = { params: Promise<{ kumbungId: string }> }

const POLL_INTERVAL_MS = 8000
// Vercel free tier timeout is 60s; close stream at 55s so client auto-reconnects cleanly
const MAX_DURATION_MS = 55000

/**
 * GET /api/iot/stream/[kumbungId]
 *
 * Server-Sent Events (SSE) stream for real-time kumbung sensor data.
 * The client (EventSource) auto-reconnects after MAX_DURATION_MS.
 *
 * Events emitted:
 *   - sensor    — latest sensor reading
 *   - actuator  — current actuator state
 *   - alert     — any new unresolved critical alert
 *   - heartbeat — keep-alive every poll cycle
 */
export async function GET(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { kumbungId } = await params

  // Verify ownership
  const kumbungRows = await db
    .select({ id: kumbung.id })
    .from(kumbung)
    .where(
      and(
        eq(kumbung.id, kumbungId),
        eq(kumbung.organizationId, session.organizationId),
        isNull(kumbung.deletedAt)
      )
    )
    .limit(1)

  if (kumbungRows.length === 0) {
    return new Response('Not found', { status: 404 })
  }

  const encoder = new TextEncoder()

  function encode(event: SensorSSEEvent): Uint8Array {
    return encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
  }

  function heartbeat(): Uint8Array {
    const ev: SensorSSEEvent = {
      type: 'heartbeat',
      kumbungId,
      timestamp: new Date().toISOString(),
      data: null,
    }
    return encoder.encode(`data: ${JSON.stringify(ev)}\n\n`)
  }

  async function fetchLatestSensor() {
    const rows = await db
      .select()
      .from(sensorData)
      .where(eq(sensorData.kumbungId, kumbungId))
      .orderBy(desc(sensorData.recordedAt))
      .limit(1)
    return rows[0] ?? null
  }

  async function fetchActuatorStatus() {
    const rows = await db
      .select()
      .from(actuatorStatus)
      .where(eq(actuatorStatus.kumbungId, kumbungId))
      .limit(1)
    return rows[0] ?? null
  }

  async function fetchLatestCriticalAlert() {
    const rows = await db
      .select({ id: alertsTable.id, severity: alertsTable.severity, title: alertsTable.title })
      .from(alertsTable)
      .where(
        and(
          eq(alertsTable.kumbungId, kumbungId),
          eq(alertsTable.isResolved, false),
          eq(alertsTable.severity, 'critical')
        )
      )
      .orderBy(desc(alertsTable.createdAt))
      .limit(1)
    return rows[0] ?? null
  }

  const stream = new ReadableStream({
    async start(controller) {
      const startTime = Date.now()
      let closed = false

      function safeEnqueue(chunk: Uint8Array) {
        if (closed) return
        try {
          controller.enqueue(chunk)
        } catch {
          closed = true
        }
      }

      async function pushLatestData() {
        const [sensor, actuator, alert] = await Promise.all([
          fetchLatestSensor(),
          fetchActuatorStatus(),
          fetchLatestCriticalAlert(),
        ])

        if (sensor) {
          safeEnqueue(
            encode({
              type: 'sensor',
              kumbungId,
              timestamp: sensor.recordedAt.toISOString(),
              data: {
                deviceId: kumbungId,
                temperature: sensor.temperature ? Number(sensor.temperature) : undefined,
                humidity: sensor.humidity ? Number(sensor.humidity) : undefined,
                co2Ppm: sensor.co2Ppm ?? undefined,
                moisture: sensor.moisture ? Number(sensor.moisture) : undefined,
              },
            })
          )
        }

        if (actuator) {
          safeEnqueue(
            encode({
              type: 'actuator',
              kumbungId,
              timestamp: actuator.updatedAt.toISOString(),
              data: {
                deviceId: kumbungId,
                fogger: actuator.fogger,
                fan: actuator.fan,
                exhaust: actuator.exhaust,
                light: actuator.light,
              },
            })
          )
        }

        if (alert) {
          safeEnqueue(
            encode({
              type: 'alert',
              kumbungId,
              timestamp: new Date().toISOString(),
              data: { alertId: alert.id, severity: alert.severity, title: alert.title },
            })
          )
        }

        if (!sensor && !actuator) {
          safeEnqueue(heartbeat())
        }
      }

      // Send initial data immediately
      await pushLatestData()

      // Poll on interval
      const interval = setInterval(async () => {
        if (closed || Date.now() - startTime >= MAX_DURATION_MS) {
          clearInterval(interval)
          if (!closed) {
            closed = true
            try { controller.close() } catch { /* already closed */ }
          }
          return
        }
        await pushLatestData()
      }, POLL_INTERVAL_MS)

      // Close on client disconnect
      request.signal.addEventListener('abort', () => {
        closed = true
        clearInterval(interval)
        try { controller.close() } catch { /* already closed */ }
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // disable nginx buffering (Vercel)
    },
  })
}
