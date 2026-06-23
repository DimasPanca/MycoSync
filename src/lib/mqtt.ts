import mqtt from 'mqtt'
import type { CommandPayload } from './iot-contract'

type PublishOptions = {
  qos?: 0 | 1 | 2
  retain?: boolean
}

/**
 * One-shot MQTT publish — connects, publishes, disconnects.
 * Safe for Vercel serverless (no persistent connection).
 */
export async function publishMqtt(
  topic: string,
  payload: unknown,
  options: PublishOptions = {}
): Promise<void> {
  const brokerUrl = process.env.HIVEMQ_BROKER_URL
  const username = process.env.HIVEMQ_USERNAME
  const password = process.env.HIVEMQ_PASSWORD

  if (!brokerUrl || !username || !password) {
    throw new Error('HIVEMQ env vars not configured')
  }

  const url = brokerUrl.startsWith('mqtt') ? brokerUrl : `mqtts://${brokerUrl}`

  const client = await mqtt.connectAsync(url, {
    username,
    password,
    clientId: `mycosync-server-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    clean: true,
    connectTimeout: 8000,
    reconnectPeriod: 0, // no auto-reconnect in one-shot mode
  })

  try {
    await client.publishAsync(topic, JSON.stringify(payload), {
      qos: options.qos ?? 1,
      retain: options.retain ?? false,
    })
  } finally {
    await client.endAsync()
  }
}

/**
 * Publish an actuator command to a specific kumbung.
 */
export async function publishCommand(
  orgId: string,
  kumbungId: string,
  command: CommandPayload
): Promise<void> {
  const topic = `mycosync/${orgId}/kumbung/${kumbungId}/commands`
  await publishMqtt(topic, command, { qos: 1 })
}

/**
 * Build the MQTT topic prefix for a kumbung.
 * Edge devices should subscribe to:
 *   {prefix}/commands
 * And publish to:
 *   {prefix}/sensors
 *   {prefix}/status
 */
export function kumbungTopicPrefix(orgId: string, kumbungId: string): string {
  return `mycosync/${orgId}/kumbung/${kumbungId}`
}
