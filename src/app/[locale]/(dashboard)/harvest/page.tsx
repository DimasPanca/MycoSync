import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq, and, isNull, desc, sql } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { batches, kumbung, harvestLogs } from '@/db/schema'
import { predictNextHarvest } from '@/lib/harvest-prediction'
import { HarvestClient, type HarvestLogRow, type HarvestPredictionRow } from '@/components/harvest/harvest-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('harvest')
  return { title: t('title') }
}

export default async function HarvestPage() {
  const session = await verifySession()
  const orgId = session.organizationId

  const [activeBatchRows, logRows] = await Promise.all([
    db
      .select({ batch: batches, kumbungName: kumbung.name })
      .from(batches)
      .leftJoin(kumbung, eq(batches.kumbungId, kumbung.id))
      .where(
        and(
          eq(batches.organizationId, orgId),
          isNull(batches.deletedAt),
          sql`${batches.currentStage} NOT IN ('completed', 'failed')`
        )
      ),

    db
      .select({
        log: harvestLogs,
        batchCode: batches.batchCode,
        kumbungName: kumbung.name,
      })
      .from(harvestLogs)
      .leftJoin(batches, eq(harvestLogs.batchId, batches.id))
      .leftJoin(kumbung, eq(harvestLogs.kumbungId, kumbung.id))
      .where(eq(harvestLogs.organizationId, orgId))
      .orderBy(desc(harvestLogs.harvestedAt))
      .limit(500),
  ])

  // Group harvest stats per batch
  const countByBatch = new Map<string, number>()
  const lastDateByBatch = new Map<string, Date>()
  for (const r of logRows) {
    const bId = r.log.batchId
    countByBatch.set(bId, (countByBatch.get(bId) ?? 0) + 1)
    if (!lastDateByBatch.has(bId)) lastDateByBatch.set(bId, r.log.harvestedAt) // logs are desc
  }

  // Predictions (rotation schedule)
  const predictions: HarvestPredictionRow[] = []
  for (const { batch, kumbungName } of activeBatchRows) {
    const p = predictNextHarvest(
      batch,
      countByBatch.get(batch.id) ?? 0,
      lastDateByBatch.get(batch.id) ?? null
    )
    if (p) {
      predictions.push({
        batchId: batch.id,
        batchCode: batch.batchCode,
        kumbungName,
        date: p.date,
        daysRemaining: p.daysRemaining,
        flushNumber: p.flushNumber,
        confidence: p.confidence,
      })
    }
  }
  predictions.sort((a, b) => a.date.getTime() - b.date.getTime())

  // Summary aggregates
  let totalWeight = 0
  let totalRevenue = 0
  let gradeACount = 0
  const batchesWithHarvest = new Set<string>()
  for (const r of logRows) {
    const w = Number(r.log.weightKg)
    totalWeight += w
    if (r.log.pricePerKg) totalRevenue += w * Number(r.log.pricePerKg)
    if (r.log.quality === 'grade_a') gradeACount++
    batchesWithHarvest.add(r.log.batchId)
  }

  const summary = {
    totalWeightKg: totalWeight,
    totalRevenue,
    avgYieldKg: batchesWithHarvest.size > 0 ? totalWeight / batchesWithHarvest.size : 0,
    gradeAPercent: logRows.length > 0 ? (gradeACount / logRows.length) * 100 : 0,
    harvestCount: logRows.length,
  }

  const logs: HarvestLogRow[] = logRows.map((r) => ({
    ...r.log,
    batchCode: r.batchCode,
    kumbungName: r.kumbungName,
  }))

  const batchOptions = activeBatchRows.map(({ batch, kumbungName }) => ({
    id: batch.id,
    code: batch.batchCode,
    kumbungName,
  }))

  return (
    <HarvestClient
      summary={summary}
      predictions={predictions}
      logs={logs}
      batchOptions={batchOptions}
    />
  )
}
