import { db } from '@/db'
import { alerts, batches } from '@/db/schema'
import { eq, and, isNull, sql } from 'drizzle-orm'
import type { AlertType } from '@/db/schema'
import type { SensorPayload } from './iot-contract'
import {
  detectAnomalies,
  VARIABLE_BANDS,
  type AnomalyStage,
  type CriticalVariable,
} from './anomaly-detection'

/**
 * Run after every sensor data ingest.
 *
 * Uses the central anomaly-detection rule engine (PRD Table 2.1, 7 critical
 * variables) to classify the reading for the active batch stage, then:
 *  - creates an alert for each out-of-range variable (deduplicated),
 *  - auto-resolves existing alerts for variables that have returned to normal.
 */
export async function runAlertEngine(
  kumbungId: string,
  orgId: string,
  reading: SensorPayload
): Promise<void> {
  const stage = await resolveStage(kumbungId)

  const reusableReading = {
    temperature: reading.temperature,
    humidity: reading.humidity,
    co2Ppm: reading.co2Ppm,
    moisture: reading.moisture,
  }

  const anomalies = detectAnomalies(reusableReading, stage)
  const anomalousVars = new Set(anomalies.map((a) => a.variable))

  // 1. Create alerts for detected anomalies (deduplicated by type).
  for (const anomaly of anomalies) {
    const existing = await db
      .select({ id: alerts.id })
      .from(alerts)
      .where(
        and(
          eq(alerts.kumbungId, kumbungId),
          eq(alerts.type, anomaly.alertType),
          eq(alerts.isResolved, false)
        )
      )
      .limit(1)

    if (existing.length === 0) {
      await db.insert(alerts).values({
        organizationId: orgId,
        kumbungId,
        type: anomaly.alertType,
        severity: anomaly.severity,
        title: anomaly.title,
        description: anomaly.description,
        recommendedAction: anomaly.recommendedAction,
        sensorValue: String(anomaly.value),
        thresholdValue: String(anomaly.threshold),
      })
    }
  }

  // 2. Auto-resolve alerts for the sensor-backed variables that are now normal.
  const sensorVars: CriticalVariable[] = ['temperature', 'humidity', 'co2Ppm', 'moisture']
  for (const key of sensorVars) {
    const value = reusableReading[key as 'temperature' | 'humidity' | 'co2Ppm' | 'moisture']
    if (value === undefined || value === null) continue
    if (anomalousVars.has(key)) continue
    await autoResolveAlerts(kumbungId, key)
  }
}

async function resolveStage(kumbungId: string): Promise<AnomalyStage> {
  const activeBatch = await db
    .select({ currentStage: batches.currentStage })
    .from(batches)
    .where(
      and(
        eq(batches.kumbungId, kumbungId),
        isNull(batches.deletedAt),
        sql`${batches.currentStage} NOT IN ('completed', 'failed')`
      )
    )
    .orderBy(batches.startedAt)
    .limit(1)

  return activeBatch[0]?.currentStage === 'incubation' ? 'incubation' : 'fruiting'
}

async function autoResolveAlerts(kumbungId: string, variable: CriticalVariable): Promise<void> {
  const typesToResolve = getAlertTypesForVariable(variable)
  if (typesToResolve.length === 0) return

  await db
    .update(alerts)
    .set({ isResolved: true, resolvedAt: new Date() })
    .where(
      and(
        eq(alerts.kumbungId, kumbungId),
        eq(alerts.isResolved, false),
        sql`${alerts.type} = ANY(ARRAY[${sql.raw(typesToResolve.map((t) => `'${t}'`).join(','))}]::alert_type[])`
      )
    )
}

function getAlertTypesForVariable(variable: CriticalVariable): AlertType[] {
  const map: Partial<Record<CriticalVariable, AlertType[]>> = {
    temperature: ['temperature_high', 'temperature_low'],
    humidity: ['humidity_high', 'humidity_low'],
    co2Ppm: ['co2_high'],
    moisture: ['moisture_out_of_range'],
  }
  return map[variable] ?? []
}

// Re-export bands so callers can reference optimal ranges without a second import.
export { VARIABLE_BANDS }

/**
 * Create a system_offline alert when a device stops reporting.
 * Call this from a scheduled job or when detecting stale lastSeenAt.
 */
export async function createOfflineAlert(
  kumbungId: string,
  orgId: string,
  kumbungName: string
): Promise<void> {
  const existing = await db
    .select({ id: alerts.id })
    .from(alerts)
    .where(
      and(
        eq(alerts.kumbungId, kumbungId),
        eq(alerts.type, 'system_offline'),
        eq(alerts.isResolved, false)
      )
    )
    .limit(1)

  if (existing.length > 0) return

  await db.insert(alerts).values({
    organizationId: orgId,
    kumbungId,
    type: 'system_offline',
    severity: 'critical',
    title: `${kumbungName} is offline`,
    description: 'No sensor data received in the last 15 minutes.',
    recommendedAction: 'Check power supply, network connection, and edge device status.',
  })
}
