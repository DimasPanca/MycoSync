/**
 * MycoSync IoT API Contract
 *
 * This file defines the canonical message formats exchanged between the
 * MycoSync backend and all edge devices (Raspberry Pi, OrangePi, ESP32, etc.).
 *
 * MQTT Topics:
 *   Inbound  (edge → broker → webhook → backend):
 *     mycosync/{org_id}/kumbung/{kumbung_id}/sensors   — sensor readings
 *     mycosync/{org_id}/kumbung/{kumbung_id}/status    — actuator state reports
 *
 *   Outbound (backend → broker → edge subscribes):
 *     mycosync/{org_id}/kumbung/{kumbung_id}/commands  — actuator commands
 */

// ─── Inbound: Sensor Reading ─────────────────────────────────────────────────

/**
 * Published by edge device to:
 *   mycosync/{org_id}/kumbung/{kumbung_id}/sensors
 *
 * Recommended interval: every 3 minutes.
 * All numeric fields are optional — send what sensors you have.
 */
export type SensorPayload = {
  /** Unique device identifier (must match kumbung.deviceId in DB) */
  deviceId: string
  /** Temperature in degrees Celsius (e.g. 26.4) */
  temperature?: number
  /** Relative humidity percentage (e.g. 87.2) */
  humidity?: number
  /** CO₂ concentration in ppm (e.g. 820) */
  co2Ppm?: number
  /** Substrate moisture percentage (e.g. 62.1) */
  moisture?: number
  /**
   * Optional raw sensor dump for debugging.
   * Anything you want to store but don't need structured.
   */
  raw?: Record<string, unknown>
}

/**
 * Example JSON:
 * {
 *   "deviceId": "kumbung-a1-rpi",
 *   "temperature": 26.4,
 *   "humidity": 87.2,
 *   "co2Ppm": 820,
 *   "moisture": 62.1
 * }
 */

// ─── Inbound: Actuator Status Report ─────────────────────────────────────────

/**
 * Published by edge device to:
 *   mycosync/{org_id}/kumbung/{kumbung_id}/status
 *
 * Send after each actuator state change, or as a periodic heartbeat.
 */
export type ActuatorStatusPayload = {
  deviceId: string
  fogger: boolean
  fan: boolean
  exhaust: boolean
  light: boolean
  /** Optional: command_id this status is a response to */
  commandId?: string
}

/**
 * Example JSON:
 * {
 *   "deviceId": "kumbung-a1-rpi",
 *   "fogger": true,
 *   "fan": false,
 *   "exhaust": true,
 *   "light": false,
 *   "commandId": "uuid-of-command-being-confirmed"
 * }
 */

// ─── Outbound: Actuator Command ───────────────────────────────────────────────

/**
 * Published by backend to:
 *   mycosync/{org_id}/kumbung/{kumbung_id}/commands
 *
 * Edge device MUST subscribe to this topic and react within 5 seconds.
 * After execution, edge MUST publish an ActuatorStatusPayload to /status.
 */
export type CommandPayload = {
  /** Matches actuatorCommands.id in DB — used to confirm execution */
  commandId: string
  /** The actuator to control */
  actuator: 'fogger' | 'fan' | 'exhaust' | 'light'
  /** true = turn on, false = turn off */
  state: boolean
  /** Unix timestamp (ms) when command was issued */
  issuedAt: number
  /** Milliseconds before edge should abort if not yet executed (default: 30000) */
  timeoutMs?: number
}

/**
 * Example JSON:
 * {
 *   "commandId": "550e8400-e29b-41d4-a716-446655440000",
 *   "actuator": "fogger",
 *   "state": true,
 *   "issuedAt": 1720000000000,
 *   "timeoutMs": 30000
 * }
 */

// ─── HiveMQ Webhook Ingest Format ────────────────────────────────────────────

/**
 * HiveMQ Cloud Data Integrations webhook payload format.
 * Our POST /api/iot/ingest receives this shape.
 *
 * The `payload` field is base64-encoded JSON of either SensorPayload
 * or ActuatorStatusPayload depending on the topic.
 */
export type HiveMQWebhookPayload = {
  topic: string
  payload: string // base64-encoded JSON
  qos: 0 | 1 | 2
  retain: boolean
  timestamp: string // ISO 8601
  clientId?: string
}

// ─── Internal SSE Event ───────────────────────────────────────────────────────

/**
 * Shape of data pushed to the frontend via SSE.
 * Sent on /api/iot/stream/[kumbungId].
 */
export type SensorSSEEvent = {
  type: 'sensor' | 'actuator' | 'alert' | 'heartbeat'
  kumbungId: string
  timestamp: string
  data:
    | SensorPayload
    | ActuatorStatusPayload
    | { alertId: string; severity: string; title: string }
    | null
}

// ─── Type Guards ─────────────────────────────────────────────────────────────

export function isSensorPayload(v: unknown): v is SensorPayload {
  return (
    typeof v === 'object' &&
    v !== null &&
    'deviceId' in v &&
    typeof (v as SensorPayload).deviceId === 'string'
  )
}

export function isActuatorStatusPayload(v: unknown): v is ActuatorStatusPayload {
  return (
    typeof v === 'object' &&
    v !== null &&
    'deviceId' in v &&
    'fogger' in v &&
    'fan' in v &&
    'exhaust' in v &&
    'light' in v
  )
}
