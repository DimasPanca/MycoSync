import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSession } from '@/lib/session'
import { dispatchCommand } from '@/lib/commands'

type Params = { params: Promise<{ kumbungId: string }> }

/**
 * POST /api/iot/command/[kumbungId]
 *
 * Issues an actuator command for a kumbung. Delegates to dispatchCommand,
 * the shared helper also used by the recommendations-page server action.
 *
 * Body: { actuator: 'fogger'|'fan'|'exhaust'|'light', state: boolean }
 */
export async function POST(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { kumbungId } = await params

  let body: { actuator?: string; state?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const result = await dispatchCommand({
    orgId: session.organizationId,
    userId: session.userId,
    kumbungId,
    actuator: body.actuator ?? '',
    state: body.state,
  })

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }

  return NextResponse.json({ ok: true, commandId: result.commandId, status: 'sent' })
}
