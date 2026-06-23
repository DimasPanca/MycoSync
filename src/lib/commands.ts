import 'server-only'
import { db } from '@/db'
import { kumbung, actuatorCommands } from '@/db/schema'
import { eq, and, isNull } from 'drizzle-orm'
import { publishCommand } from './mqtt'
import type { CommandPayload } from './iot-contract'

export type ActuatorName = 'fogger' | 'fan' | 'exhaust' | 'light'

export type DispatchResult =
  | { ok: true; commandId: string }
  | { ok: false; error: string; status: number }

const VALID_ACTUATORS: ActuatorName[] = ['fogger', 'fan', 'exhaust', 'light']

/**
 * Shared actuator-command dispatch used by both the IoT command API route
 * and the recommendations-page server action.
 *
 * 1. Validates the kumbung belongs to the org
 * 2. Persists the command (status: pending)
 * 3. Publishes to MQTT (status: sent) — or marks failed
 */
export async function dispatchCommand(opts: {
  orgId: string
  userId: string
  kumbungId: string
  actuator: string
  state: unknown
}): Promise<DispatchResult> {
  const { orgId, userId, kumbungId, actuator, state } = opts

  if (!VALID_ACTUATORS.includes(actuator as ActuatorName) || typeof state !== 'boolean') {
    return {
      ok: false,
      status: 422,
      error: 'Invalid command: actuator must be fogger|fan|exhaust|light, state must be boolean',
    }
  }

  // Verify ownership
  const rows = await db
    .select({ id: kumbung.id })
    .from(kumbung)
    .where(
      and(
        eq(kumbung.id, kumbungId),
        eq(kumbung.organizationId, orgId),
        isNull(kumbung.deletedAt)
      )
    )
    .limit(1)

  if (rows.length === 0) {
    return { ok: false, status: 404, error: 'Kumbung not found' }
  }

  const commandType =
    `${actuator}_${state ? 'on' : 'off'}` as CommandType

  const [command] = await db
    .insert(actuatorCommands)
    .values({
      kumbungId,
      commandType,
      issuedBy: userId,
      status: 'pending',
    })
    .returning()

  const payload: CommandPayload = {
    commandId: command.id,
    actuator: actuator as ActuatorName,
    state,
    issuedAt: Date.now(),
    timeoutMs: 30000,
  }

  try {
    await publishCommand(orgId, kumbungId, payload)
    await db
      .update(actuatorCommands)
      .set({ status: 'sent', sentAt: new Date() })
      .where(eq(actuatorCommands.id, command.id))

    return { ok: true, commandId: command.id }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'MQTT publish failed'
    await db
      .update(actuatorCommands)
      .set({ status: 'failed', errorMessage: message })
      .where(eq(actuatorCommands.id, command.id))

    return { ok: false, status: 502, error: message }
  }
}

type CommandType =
  | 'fogger_on'
  | 'fogger_off'
  | 'fan_on'
  | 'fan_off'
  | 'exhaust_on'
  | 'exhaust_off'
  | 'light_on'
  | 'light_off'
