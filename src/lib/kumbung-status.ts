import 'server-only'
import { db } from '@/db'
import { sensorData, batches, SENSOR_THRESHOLDS } from '@/db/schema'
import { and, isNull, desc, inArray, sql } from 'drizzle-orm'
import { getSensorStatus } from './utils'
import type { Kumbung, BatchStage } from '@/db/schema'
import type {
  KumbungOverallStatus,
  LatestReading,
  KumbungWithStatus,
} from './kumbung-status.shared'

// Re-export client-safe types so existing server-side imports keep working
export type { KumbungOverallStatus, LatestReading, KumbungWithStatus }
export { STATUS_STYLES } from './kumbung-status.shared'

/** A reading is considered stale (device likely offline) after this gap. */
const STALE_THRESHOLD_MS = 15 * 60 * 1000

/**
 * Enriches a list of kumbung with their latest sensor reading and an overall
 * health status (green/yellow/red) computed against the thresholds for the
 * active batch stage.
 */
export async function attachKumbungStatus(
  kumbungList: Kumbung[]
): Promise<KumbungWithStatus[]> {
  if (kumbungList.length === 0) return []

  const ids = kumbungList.map((k) => k.id)

  const [readings, activeBatches] = await Promise.all([
    // Latest reading per kumbung — one row each via DISTINCT ON
    db
      .selectDistinctOn([sensorData.kumbungId])
      .from(sensorData)
      .where(inArray(sensorData.kumbungId, ids))
      .orderBy(sensorData.kumbungId, desc(sensorData.recordedAt)),

    // Active (non-terminal) batch stage per kumbung
    db
      .select({ kumbungId: batches.kumbungId, stage: batches.currentStage })
      .from(batches)
      .where(
        and(
          inArray(batches.kumbungId, ids),
          isNull(batches.deletedAt),
          sql`${batches.currentStage} NOT IN ('completed', 'failed')`
        )
      ),
  ])

  const readingByKumbung = new Map<string, (typeof readings)[number]>()
  for (const r of readings) readingByKumbung.set(r.kumbungId, r)

  const stageByKumbung = new Map<string, BatchStage>()
  for (const b of activeBatches) stageByKumbung.set(b.kumbungId, b.stage)

  return kumbungList.map((k) => {
    const raw = readingByKumbung.get(k.id)
    const stage: 'incubation' | 'fruiting' =
      stageByKumbung.get(k.id) === 'incubation' ? 'incubation' : 'fruiting'

    const latestReading: LatestReading | null = raw
      ? {
          temperature: raw.temperature !== null ? Number(raw.temperature) : null,
          humidity: raw.humidity !== null ? Number(raw.humidity) : null,
          co2Ppm: raw.co2Ppm ?? null,
          moisture: raw.moisture !== null ? Number(raw.moisture) : null,
          recordedAt: raw.recordedAt,
        }
      : null

    const status = computeOverallStatus(k, latestReading, stage)

    return { ...k, latestReading, status, stage }
  })
}

function computeOverallStatus(
  k: Kumbung,
  reading: LatestReading | null,
  stage: 'incubation' | 'fruiting'
): KumbungOverallStatus {
  if (!reading) return 'no_data'

  const isStale = Date.now() - reading.recordedAt.getTime() > STALE_THRESHOLD_MS
  if (!k.isOnline || isStale) return 'offline'

  const th = SENSOR_THRESHOLDS[stage]
  const checks: ('optimal' | 'warning' | 'critical')[] = []

  if (reading.temperature !== null)
    checks.push(getSensorStatus(reading.temperature, th.temperature.min, th.temperature.max))
  if (reading.humidity !== null)
    checks.push(getSensorStatus(reading.humidity, th.humidity.min, th.humidity.max))
  if (reading.co2Ppm !== null)
    checks.push(getSensorStatus(reading.co2Ppm, th.co2Ppm.min, th.co2Ppm.max))
  if (reading.moisture !== null)
    checks.push(getSensorStatus(reading.moisture, th.moisture.min, th.moisture.max))

  if (checks.length === 0) return 'no_data'
  if (checks.includes('critical')) return 'critical'
  if (checks.includes('warning')) return 'warning'
  return 'optimal'
}
