// ─────────────────────────────────────────────────────────────────────────────
// MycoSync Anomaly Detection Engine
//
// Client-safe, dependency-free rule engine for the 7 critical cultivation
// variables defined in PRD Table 2.1. Classifies each reading into a severity
// band (optimal / warning / critical) and produces an actionable recommendation.
//
// No `server-only` or db imports — both the server-side alert engine
// (`src/lib/alerts.ts`) and client components may import from here.
// ─────────────────────────────────────────────────────────────────────────────

import type { AlertType, AlertSeverity } from '@/db/schema'

/** The 7 critical variables tracked for oyster mushroom cultivation (PRD Table 2.1). */
export type CriticalVariable =
  | 'temperature'
  | 'humidity'
  | 'co2Ppm'
  | 'moisture'
  | 'lightLux'
  | 'airflow'
  | 'substratePh'

export type AnomalyStage = 'incubation' | 'fruiting'

export type AnomalyDirection = 'high' | 'low'

/**
 * A graduated band for a single variable.
 * - within [optimalMin, optimalMax]              → optimal
 * - outside optimal but within [critMin, critMax] → warning
 * - outside [critMin, critMax]                    → critical
 */
type Band = {
  optimalMin: number
  optimalMax: number
  critMin: number
  critMax: number
  unit: string
  /** Whether live edge sensors currently feed this variable. */
  sensorBacked: boolean
}

/**
 * Stage-aware bands for all 7 variables.
 * The 4 sensor-backed variables drive live alerts today; the remaining 3
 * (light, airflow, substrate pH) are defined for forward-compatibility and
 * are evaluated only when a value is supplied.
 */
export const VARIABLE_BANDS: Record<AnomalyStage, Record<CriticalVariable, Band>> = {
  incubation: {
    temperature: { optimalMin: 22, optimalMax: 28, critMin: 18, critMax: 32, unit: '°C', sensorBacked: true },
    humidity: { optimalMin: 70, optimalMax: 85, critMin: 60, critMax: 95, unit: '%', sensorBacked: true },
    co2Ppm: { optimalMin: 0, optimalMax: 3000, critMin: 0, critMax: 5000, unit: 'ppm', sensorBacked: true },
    moisture: { optimalMin: 60, optimalMax: 65, critMin: 50, critMax: 75, unit: '%', sensorBacked: true },
    lightLux: { optimalMin: 0, optimalMax: 50, critMin: 0, critMax: 200, unit: 'lux', sensorBacked: false },
    airflow: { optimalMin: 0.1, optimalMax: 0.5, critMin: 0, critMax: 1.0, unit: 'm/s', sensorBacked: false },
    substratePh: { optimalMin: 5.5, optimalMax: 7.0, critMin: 4.5, critMax: 8.0, unit: 'pH', sensorBacked: false },
  },
  fruiting: {
    temperature: { optimalMin: 24, optimalMax: 28, critMin: 20, critMax: 32, unit: '°C', sensorBacked: true },
    humidity: { optimalMin: 80, optimalMax: 95, critMin: 70, critMax: 98, unit: '%', sensorBacked: true },
    co2Ppm: { optimalMin: 0, optimalMax: 1200, critMin: 0, critMax: 2000, unit: 'ppm', sensorBacked: true },
    moisture: { optimalMin: 60, optimalMax: 65, critMin: 50, critMax: 75, unit: '%', sensorBacked: true },
    lightLux: { optimalMin: 200, optimalMax: 1000, critMin: 50, critMax: 2000, unit: 'lux', sensorBacked: false },
    airflow: { optimalMin: 0.3, optimalMax: 0.8, critMin: 0.1, critMax: 1.5, unit: 'm/s', sensorBacked: false },
    substratePh: { optimalMin: 5.5, optimalMax: 7.0, critMin: 4.5, critMax: 8.0, unit: 'pH', sensorBacked: false },
  },
}

export type Anomaly = {
  variable: CriticalVariable
  severity: AlertSeverity
  direction: AnomalyDirection
  value: number
  threshold: number
  optimalMin: number
  optimalMax: number
  unit: string
  alertType: AlertType
  title: string
  description: string
  recommendedAction: string
}

type Reading = Partial<Record<CriticalVariable, number | null | undefined>>

const ALERT_TYPES: Record<CriticalVariable, { high: AlertType; low: AlertType }> = {
  temperature: { high: 'temperature_high', low: 'temperature_low' },
  humidity: { high: 'humidity_high', low: 'humidity_low' },
  co2Ppm: { high: 'co2_high', low: 'co2_high' },
  moisture: { high: 'moisture_out_of_range', low: 'moisture_out_of_range' },
  lightLux: { high: 'custom', low: 'custom' },
  airflow: { high: 'custom', low: 'custom' },
  substratePh: { high: 'custom', low: 'custom' },
}

const LABELS: Record<CriticalVariable, string> = {
  temperature: 'Temperature',
  humidity: 'Humidity',
  co2Ppm: 'CO₂',
  moisture: 'Substrate Moisture',
  lightLux: 'Light Intensity',
  airflow: 'Air Circulation',
  substratePh: 'Substrate pH',
}

/** Recommended actions keyed by variable + direction. */
const RECOMMENDATIONS: Record<CriticalVariable, { high: string; low: string }> = {
  temperature: {
    high: 'Open vents, turn on the exhaust fan, and activate foggers to cool the chamber.',
    low: 'Close vents, reduce exhaust, and check for cold air leaks or insufficient insulation.',
  },
  humidity: {
    high: 'Increase ventilation, reduce fogging frequency, and clear any standing water.',
    low: 'Activate the fogger immediately, check the water reservoir, and seal air leaks.',
  },
  co2Ppm: {
    high: 'Increase fresh-air exchange and turn on the exhaust fan — high CO₂ deforms fruiting bodies.',
    low: 'CO₂ is unusually low; verify sensor calibration and airflow balance.',
  },
  moisture: {
    high: 'Reduce watering, improve drainage, and inspect substrate for waterlogging.',
    low: 'Increase misting and review the substrate preparation moisture content.',
  },
  lightLux: {
    high: 'Shade the chamber — excessive light dries caps and darkens pigmentation.',
    low: 'Add indirect grow lighting; fruiting needs light to trigger pinning and shape caps.',
  },
  airflow: {
    high: 'Reduce fan speed — excessive airflow dries out pins and young fruit bodies.',
    low: 'Increase fan/exhaust cycles to prevent stale air and CO₂ buildup.',
  },
  substratePh: {
    high: 'Substrate is too alkaline; adjust lime dosing in the next preparation cycle.',
    low: 'Substrate is too acidic; add agricultural lime during preparation to buffer pH.',
  },
}

/** Critical-severity variables get this class; others default to warning. */
const CRITICAL_WHEN_OUT: Record<CriticalVariable, boolean> = {
  temperature: true,
  humidity: true,
  co2Ppm: false,
  moisture: false,
  lightLux: false,
  airflow: false,
  substratePh: false,
}

function classifyVariable(
  variable: CriticalVariable,
  value: number,
  band: Band
): Anomaly | null {
  const inOptimal = value >= band.optimalMin && value <= band.optimalMax
  if (inOptimal) return null

  const direction: AnomalyDirection = value > band.optimalMax ? 'high' : 'low'
  const beyondCritical = value > band.critMax || value < band.critMin

  // Variables flagged critical-when-out escalate to "critical" past the hard
  // bound; everything else escalates only its inherently critical direction.
  const severity: AlertSeverity = beyondCritical
    ? CRITICAL_WHEN_OUT[variable] || isInherentlyCriticalLow(variable, direction)
      ? 'critical'
      : 'warning'
    : 'warning'

  const threshold = direction === 'high' ? band.optimalMax : band.optimalMin
  const label = LABELS[variable]

  return {
    variable,
    severity,
    direction,
    value,
    threshold,
    optimalMin: band.optimalMin,
    optimalMax: band.optimalMax,
    unit: band.unit,
    alertType: ALERT_TYPES[variable][direction],
    title: `${label} ${direction === 'high' ? 'Too High' : 'Too Low'}`,
    description: `${label} is ${value}${band.unit}, ${
      direction === 'high' ? 'above' : 'below'
    } the optimal ${band.optimalMin}–${band.optimalMax}${band.unit} range for the ${''}current stage.`,
    recommendedAction: RECOMMENDATIONS[variable][direction],
  }
}

/** Low humidity is the classic contamination risk — always critical. */
function isInherentlyCriticalLow(variable: CriticalVariable, dir: AnomalyDirection): boolean {
  return variable === 'humidity' && dir === 'low'
}

/**
 * Evaluate a reading against the stage's bands and return all anomalies.
 * Only variables with a finite numeric value are evaluated.
 */
export function detectAnomalies(reading: Reading, stage: AnomalyStage): Anomaly[] {
  const bands = VARIABLE_BANDS[stage]
  const anomalies: Anomaly[] = []

  for (const key of Object.keys(bands) as CriticalVariable[]) {
    const value = reading[key]
    if (value === undefined || value === null || Number.isNaN(value)) continue
    const anomaly = classifyVariable(key, value, bands[key])
    if (anomaly) anomalies.push(anomaly)
  }

  // Critical first, then warnings
  return anomalies.sort((a, b) =>
    a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1
  )
}

/** The 7 critical variables, in display order. */
export const CRITICAL_VARIABLES: CriticalVariable[] = [
  'temperature',
  'humidity',
  'co2Ppm',
  'moisture',
  'lightLux',
  'airflow',
  'substratePh',
]

export function variableLabel(v: CriticalVariable): string {
  return LABELS[v]
}
