'use server'

import { revalidatePath } from 'next/cache'
import { eq, and } from 'drizzle-orm'
import { db } from '@/db'
import { alerts } from '@/db/schema'
import { verifySession } from '@/lib/dal'
import { getLocale } from 'next-intl/server'

export type AlertActionResult =
  | { success: true }
  | { success: false; error: string }

/**
 * Marks an alert as resolved. Scoped to the caller's organization.
 */
export async function resolveAlertAction(alertId: string): Promise<AlertActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const existing = await db
    .select({ id: alerts.id })
    .from(alerts)
    .where(and(eq(alerts.id, alertId), eq(alerts.organizationId, session.organizationId)))
    .limit(1)

  if (existing.length === 0) {
    return { success: false, error: 'Alert not found' }
  }

  await db
    .update(alerts)
    .set({ isResolved: true, resolvedAt: new Date(), resolvedBy: session.userId })
    .where(eq(alerts.id, alertId))

  revalidatePath(`/${locale}/alerts`)
  revalidatePath(`/${locale}/dashboard`)

  return { success: true }
}
