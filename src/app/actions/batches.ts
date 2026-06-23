'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { eq, and, isNull, desc } from 'drizzle-orm'
import { db } from '@/db'
import {
  batches,
  batchStageLogs,
  checklists,
  kumbung,
  STERILIZATION_CHECKLIST,
  INOCULATION_CHECKLIST,
  type ChecklistItem,
  type BatchStage,
} from '@/db/schema'
import { verifySession } from '@/lib/dal'
import { getLocale } from 'next-intl/server'
import { nextStage, stageHasChecklist } from '@/lib/batch-stages'

export type BatchActionResult =
  | { success: true; id?: string }
  | { success: false; error: string }

// Default days from inoculation to first harvest (rule-based estimate)
const DAYS_TO_FIRST_HARVEST = 35

type CreateBatchInput = {
  kumbungId: string
  batchCode: string
  spawnType?: string
  spawnBatchCode?: string
  baglogCount?: number
  startedAt?: string // ISO date
  notes?: string
}

export async function createBatchAction(input: CreateBatchInput): Promise<BatchActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  if (!input.batchCode?.trim()) return { success: false, error: 'Batch code is required' }
  if (!input.kumbungId) return { success: false, error: 'Kumbung is required' }

  // Verify kumbung ownership
  const k = await db
    .select({ id: kumbung.id })
    .from(kumbung)
    .where(
      and(
        eq(kumbung.id, input.kumbungId),
        eq(kumbung.organizationId, session.organizationId),
        isNull(kumbung.deletedAt)
      )
    )
    .limit(1)

  if (k.length === 0) return { success: false, error: 'Kumbung not found' }

  const startedAt = input.startedAt ? new Date(input.startedAt) : new Date()
  const estimatedHarvestDate = new Date(
    startedAt.getTime() + DAYS_TO_FIRST_HARVEST * 24 * 60 * 60 * 1000
  )

  const [batch] = await db
    .insert(batches)
    .values({
      organizationId: session.organizationId,
      kumbungId: input.kumbungId,
      batchCode: input.batchCode.trim(),
      spawnType: input.spawnType?.trim() || null,
      spawnBatchCode: input.spawnBatchCode?.trim() || null,
      baglogCount: input.baglogCount ?? null,
      currentStage: 'preparation',
      startedAt,
      estimatedHarvestDate,
      notes: input.notes?.trim() || null,
      createdBy: session.userId,
    })
    .returning()

  // Open the first stage log
  await db.insert(batchStageLogs).values({
    batchId: batch.id,
    stage: 'preparation',
    startedAt,
    operatorId: session.userId,
  })

  // Seed digital checklists for sterilization & inoculation
  await db.insert(checklists).values([
    {
      batchId: batch.id,
      stage: 'sterilization',
      items: STERILIZATION_CHECKLIST,
    },
    {
      batchId: batch.id,
      stage: 'inoculation',
      items: INOCULATION_CHECKLIST,
    },
  ])

  revalidatePath(`/${locale}/batches`)
  redirect(`/${locale}/batches/${batch.id}`)
}

/** Loads a batch scoped to the caller's org, or null. */
async function getOwnedBatch(batchId: string, orgId: string) {
  const rows = await db
    .select()
    .from(batches)
    .where(and(eq(batches.id, batchId), eq(batches.organizationId, orgId), isNull(batches.deletedAt)))
    .limit(1)
  return rows[0] ?? null
}

export async function advanceStageAction(batchId: string): Promise<BatchActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const batch = await getOwnedBatch(batchId, session.organizationId)
  if (!batch) return { success: false, error: 'Batch not found' }

  const current = batch.currentStage
  if (current === 'completed' || current === 'failed') {
    return { success: false, error: 'Batch is already finished' }
  }

  // Gate on required checklist for the current stage
  if (stageHasChecklist(current)) {
    const cl = await db
      .select()
      .from(checklists)
      .where(and(eq(checklists.batchId, batchId), eq(checklists.stage, current as 'preparation' | 'sterilization' | 'inoculation')))
      .limit(1)

    const checklist = cl[0]
    if (checklist) {
      const allChecked = (checklist.items as ChecklistItem[]).every((i) => i.checked)
      if (!allChecked) {
        return {
          success: false,
          error: `Complete the ${current} checklist before advancing`,
        }
      }
    }
  }

  const now = new Date()

  // Close the current open stage log
  const openLog = await db
    .select()
    .from(batchStageLogs)
    .where(and(eq(batchStageLogs.batchId, batchId), isNull(batchStageLogs.completedAt)))
    .orderBy(desc(batchStageLogs.startedAt))
    .limit(1)

  if (openLog[0]) {
    const durationHours = Math.round(
      (now.getTime() - openLog[0].startedAt.getTime()) / 3600000
    )
    await db
      .update(batchStageLogs)
      .set({ completedAt: now, durationHours })
      .where(eq(batchStageLogs.id, openLog[0].id))
  }

  const next = nextStage(current)

  if (next === null) {
    // Was fruiting → complete the batch
    await db
      .update(batches)
      .set({ currentStage: 'completed', completedAt: now, updatedAt: now })
      .where(eq(batches.id, batchId))
  } else {
    await db
      .update(batches)
      .set({ currentStage: next, updatedAt: now })
      .where(eq(batches.id, batchId))

    // Open a new stage log for the next stage
    await db.insert(batchStageLogs).values({
      batchId,
      stage: next,
      startedAt: now,
      operatorId: session.userId,
    })
  }

  revalidatePath(`/${locale}/batches/${batchId}`)
  revalidatePath(`/${locale}/batches`)
  return { success: true }
}

type LogStageInput = {
  batchId: string
  temperature?: number
  humidity?: number
  notes?: string
}

export async function logStageAction(input: LogStageInput): Promise<BatchActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const batch = await getOwnedBatch(input.batchId, session.organizationId)
  if (!batch) return { success: false, error: 'Batch not found' }

  const openLog = await db
    .select()
    .from(batchStageLogs)
    .where(and(eq(batchStageLogs.batchId, input.batchId), isNull(batchStageLogs.completedAt)))
    .orderBy(desc(batchStageLogs.startedAt))
    .limit(1)

  if (!openLog[0]) return { success: false, error: 'No active stage to log' }

  await db
    .update(batchStageLogs)
    .set({
      temperature: input.temperature !== undefined ? String(input.temperature) : openLog[0].temperature,
      humidity: input.humidity !== undefined ? String(input.humidity) : openLog[0].humidity,
      notes: input.notes ?? openLog[0].notes,
    })
    .where(eq(batchStageLogs.id, openLog[0].id))

  revalidatePath(`/${locale}/batches/${input.batchId}`)
  return { success: true }
}

export async function updateChecklistAction(
  checklistId: string,
  items: ChecklistItem[]
): Promise<BatchActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  // Verify checklist belongs to a batch in this org
  const rows = await db
    .select({ batchId: checklists.batchId })
    .from(checklists)
    .innerJoin(batches, eq(checklists.batchId, batches.id))
    .where(and(eq(checklists.id, checklistId), eq(batches.organizationId, session.organizationId)))
    .limit(1)

  if (rows.length === 0) return { success: false, error: 'Checklist not found' }

  const allChecked = items.every((i) => i.checked)

  await db
    .update(checklists)
    .set({
      items,
      completedAt: allChecked ? new Date() : null,
      operatorId: session.userId,
      updatedAt: new Date(),
    })
    .where(eq(checklists.id, checklistId))

  revalidatePath(`/${locale}/batches/${rows[0].batchId}`)
  return { success: true }
}

export async function markBatchFailedAction(batchId: string): Promise<BatchActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const batch = await getOwnedBatch(batchId, session.organizationId)
  if (!batch) return { success: false, error: 'Batch not found' }

  const now = new Date()

  await db
    .update(batchStageLogs)
    .set({ completedAt: now })
    .where(and(eq(batchStageLogs.batchId, batchId), isNull(batchStageLogs.completedAt)))

  await db
    .update(batches)
    .set({ currentStage: 'failed', completedAt: now, updatedAt: now })
    .where(eq(batches.id, batchId))

  revalidatePath(`/${locale}/batches/${batchId}`)
  revalidatePath(`/${locale}/batches`)
  return { success: true }
}
