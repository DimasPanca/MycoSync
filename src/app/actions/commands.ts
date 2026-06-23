'use server'

import { verifySession } from '@/lib/dal'
import { dispatchCommand, type ActuatorName } from '@/lib/commands'

export type CommandActionResult =
  | { success: true; commandId: string }
  | { success: false; error: string }

/**
 * Server action to issue an actuator command — used by the recommendations
 * page action buttons. Thin wrapper over the shared dispatchCommand helper.
 */
export async function issueCommandAction(
  kumbungId: string,
  actuator: ActuatorName,
  state: boolean
): Promise<CommandActionResult> {
  const session = await verifySession()

  const result = await dispatchCommand({
    orgId: session.organizationId,
    userId: session.userId,
    kumbungId,
    actuator,
    state,
  })

  if (!result.ok) return { success: false, error: result.error }
  return { success: true, commandId: result.commandId }
}
