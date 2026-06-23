'use server'

import { revalidatePath } from 'next/cache'
import { eq, and, isNull, count } from 'drizzle-orm'
import { db } from '@/db'
import { batches, harvestLogs, type HarvestQuality } from '@/db/schema'
import { verifySession } from '@/lib/dal'
import { getLocale } from 'next-intl/server'

export type HarvestActionResult =
  | { success: true }
  | { success: false; error: string }

type RecordHarvestInput = {
  batchId: string
  weightKg: number
  quality: HarvestQuality
  pricePerKg?: number
  harvestedAt?: string
  notes?: string
}

export async function recordHarvestAction(input: RecordHarvestInput): Promise<HarvestActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  if (!input.batchId) return { success: false, error: 'Batch is required' }
  if (!input.weightKg || input.weightKg <= 0) {
    return { success: false, error: 'Weight must be greater than zero' }
  }

  // Verify batch ownership + get kumbungId
  const batchRows = await db
    .select({ id: batches.id, kumbungId: batches.kumbungId })
    .from(batches)
    .where(
      and(
        eq(batches.id, input.batchId),
        eq(batches.organizationId, session.organizationId),
        isNull(batches.deletedAt)
      )
    )
    .limit(1)

  const batch = batchRows[0]
  if (!batch) return { success: false, error: 'Batch not found' }

  // Next flush number = existing count + 1
  const countRows = await db
    .select({ c: count() })
    .from(harvestLogs)
    .where(eq(harvestLogs.batchId, input.batchId))

  const harvestNumber = (countRows[0]?.c ?? 0) + 1

  await db.insert(harvestLogs).values({
    organizationId: session.organizationId,
    kumbungId: batch.kumbungId,
    batchId: input.batchId,
    harvestNumber,
    weightKg: String(input.weightKg),
    quality: input.quality,
    pricePerKg: input.pricePerKg !== undefined ? String(input.pricePerKg) : null,
    notes: input.notes?.trim() || null,
    harvestedBy: session.userId,
    harvestedAt: input.harvestedAt ? new Date(input.harvestedAt) : new Date(),
  })

  revalidatePath(`/${locale}/harvest`)
  revalidatePath(`/${locale}/batches/${input.batchId}`)
  revalidatePath(`/${locale}/dashboard`)
  return { success: true }
}
