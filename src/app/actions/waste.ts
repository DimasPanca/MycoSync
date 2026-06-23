'use server'

import { revalidatePath } from 'next/cache'
import { eq, and, isNull } from 'drizzle-orm'
import { db } from '@/db'
import { batches, wasteRecords, type WasteRoute } from '@/db/schema'
import { verifySession } from '@/lib/dal'
import { getLocale } from 'next-intl/server'

export type WasteActionResult =
  | { success: true }
  | { success: false; error: string }

type RecordWasteInput = {
  batchId?: string
  wasteType: string
  weightKg: number
  route: WasteRoute
  disposalPartner?: string
  disposedAt?: string
  notes?: string
}

export async function recordWasteAction(input: RecordWasteInput): Promise<WasteActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  if (!input.wasteType?.trim()) return { success: false, error: 'Waste type is required' }
  if (!input.weightKg || input.weightKg <= 0) {
    return { success: false, error: 'Weight must be greater than zero' }
  }

  // Optional batch linkage — derive kumbungId if provided
  let kumbungId: string | null = null
  if (input.batchId) {
    const batchRows = await db
      .select({ kumbungId: batches.kumbungId })
      .from(batches)
      .where(
        and(
          eq(batches.id, input.batchId),
          eq(batches.organizationId, session.organizationId),
          isNull(batches.deletedAt)
        )
      )
      .limit(1)

    if (batchRows.length === 0) return { success: false, error: 'Batch not found' }
    kumbungId = batchRows[0].kumbungId
  }

  await db.insert(wasteRecords).values({
    organizationId: session.organizationId,
    kumbungId,
    batchId: input.batchId ?? null,
    wasteType: input.wasteType.trim(),
    weightKg: String(input.weightKg),
    route: input.route,
    disposalPartner: input.disposalPartner?.trim() || null,
    notes: input.notes?.trim() || null,
    recordedBy: session.userId,
    disposedAt: input.disposedAt ? new Date(input.disposedAt) : new Date(),
  })

  revalidatePath(`/${locale}/waste`)
  revalidatePath(`/${locale}/dashboard`)
  return { success: true }
}
