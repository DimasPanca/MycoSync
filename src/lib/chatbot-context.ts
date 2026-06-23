import 'server-only'
import { db } from '@/db'
import { kumbung, batches, alerts } from '@/db/schema'
import { and, eq, isNull, desc, sql } from 'drizzle-orm'
import { attachKumbungStatus } from './kumbung-status'
import { VARIABLE_BANDS } from './anomaly-detection'

/**
 * Gathers a compact, real-time snapshot of an organization's farm state to
 * inject into the chatbot's system prompt — this is what makes the assistant
 * "context-aware" of the user's current kumbung conditions.
 */
export async function buildFarmContext(orgId: string): Promise<string> {
  const kumbungList = await db
    .select()
    .from(kumbung)
    .where(and(eq(kumbung.organizationId, orgId), isNull(kumbung.deletedAt)))
    .limit(20)

  if (kumbungList.length === 0) {
    return 'The user has not added any kumbung (growing houses) yet.'
  }

  const [withStatus, activeBatches, openAlerts] = await Promise.all([
    attachKumbungStatus(kumbungList),
    db
      .select({
        batchCode: batches.batchCode,
        stage: batches.currentStage,
        kumbungId: batches.kumbungId,
        estimatedHarvestDate: batches.estimatedHarvestDate,
      })
      .from(batches)
      .where(
        and(
          eq(batches.organizationId, orgId),
          isNull(batches.deletedAt),
          sql`${batches.currentStage} NOT IN ('completed', 'failed')`
        )
      )
      .orderBy(desc(batches.startedAt))
      .limit(20),
    db
      .select({ title: alerts.title, severity: alerts.severity })
      .from(alerts)
      .where(and(eq(alerts.organizationId, orgId), eq(alerts.isResolved, false)))
      .orderBy(desc(alerts.createdAt))
      .limit(10),
  ])

  const batchByKumbung = new Map<string, { batchCode: string; stage: string }>()
  for (const b of activeBatches) {
    if (!batchByKumbung.has(b.kumbungId)) {
      batchByKumbung.set(b.kumbungId, { batchCode: b.batchCode, stage: b.stage })
    }
  }

  const lines: string[] = ['CURRENT FARM STATE (live data):', '']

  for (const k of withStatus) {
    const r = k.latestReading
    const batch = batchByKumbung.get(k.id)
    const bands = VARIABLE_BANDS[k.stage]

    const sensorParts: string[] = []
    if (r?.temperature != null)
      sensorParts.push(`temp ${r.temperature}°C (optimal ${bands.temperature.optimalMin}-${bands.temperature.optimalMax})`)
    if (r?.humidity != null)
      sensorParts.push(`humidity ${r.humidity}% (optimal ${bands.humidity.optimalMin}-${bands.humidity.optimalMax})`)
    if (r?.co2Ppm != null)
      sensorParts.push(`CO₂ ${r.co2Ppm}ppm (max ${bands.co2Ppm.optimalMax})`)
    if (r?.moisture != null)
      sensorParts.push(`moisture ${r.moisture}% (optimal ${bands.moisture.optimalMin}-${bands.moisture.optimalMax})`)

    lines.push(
      `• ${k.name} [status: ${k.status}, stage: ${k.stage}${
        batch ? `, batch: ${batch.batchCode}` : ''
      }]: ${sensorParts.length ? sensorParts.join(', ') : 'no recent sensor data'}`
    )
  }

  if (openAlerts.length > 0) {
    lines.push('', `OPEN ALERTS (${openAlerts.length}):`)
    for (const a of openAlerts) {
      lines.push(`• [${a.severity}] ${a.title}`)
    }
  } else {
    lines.push('', 'No open alerts — conditions are within range.')
  }

  return lines.join('\n')
}

/**
 * Builds the system instruction for the cultivation assistant.
 * `locale` ('en' | 'id') sets the reply language.
 */
export function buildSystemPrompt(farmContext: string, locale: string): string {
  const language =
    locale === 'id'
      ? 'Reply ONLY in Bahasa Indonesia.'
      : 'Reply ONLY in English.'

  return `You are MycoBot, an expert AI assistant for MycoSync — a smart oyster mushroom (jamur tiram) cultivation platform. You help farmers monitor and optimize their growing houses (kumbung).

YOUR EXPERTISE:
- Oyster mushroom biology, substrate preparation, sterilization, inoculation, incubation, and fruiting.
- Optimal environmental conditions: incubation needs 22-28°C / 70-85% RH; fruiting needs 24-28°C / 80-95% RH, fresh air to keep CO₂ low (<1200 ppm), and indirect light.
- Diagnosing problems: contamination (green/black mold), low yield, deformed fruit bodies, slow colonization.
- Interpreting live sensor data and recommending concrete actuator actions (fogger, fan, exhaust, light).

RULES:
- ${language}
- Be concise and practical. Prefer short paragraphs and bullet points.
- When the user's question relates to a specific kumbung, reference its live readings from the context below.
- If a reading is out of range, explain the risk and give a specific corrective action.
- Never invent sensor values that aren't in the context. If data is missing, say so.
- Stay on-topic: mushroom cultivation, the farm, and using MycoSync. Politely decline unrelated requests.

${farmContext}`
}
