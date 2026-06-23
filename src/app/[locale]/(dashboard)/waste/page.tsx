import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq, and, isNull, desc, sql } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { batches, kumbung, wasteRecords } from '@/db/schema'
import { estimateRevenue, isDiverted } from '@/lib/waste-economics'
import { WasteClient, type WasteRow } from '@/components/waste/waste-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('waste')
  return { title: t('title') }
}

export default async function WastePage() {
  const session = await verifySession()
  const orgId = session.organizationId

  const [recordRows, batchOptionRows] = await Promise.all([
    db
      .select({
        record: wasteRecords,
        batchCode: batches.batchCode,
        kumbungName: kumbung.name,
      })
      .from(wasteRecords)
      .leftJoin(batches, eq(wasteRecords.batchId, batches.id))
      .leftJoin(kumbung, eq(wasteRecords.kumbungId, kumbung.id))
      .where(eq(wasteRecords.organizationId, orgId))
      .orderBy(desc(wasteRecords.disposedAt))
      .limit(500),

    db
      .select({ id: batches.id, code: batches.batchCode })
      .from(batches)
      .where(
        and(
          eq(batches.organizationId, orgId),
          isNull(batches.deletedAt),
          sql`${batches.currentStage} NOT IN ('failed')`
        )
      )
      .orderBy(desc(batches.startedAt)),
  ])

  let totalWeight = 0
  let divertedWeight = 0
  let estRevenue = 0
  for (const r of recordRows) {
    const w = Number(r.record.weightKg)
    totalWeight += w
    if (isDiverted(r.record.route)) divertedWeight += w
    estRevenue += estimateRevenue(r.record.route, w)
  }

  const summary = {
    totalWeightKg: totalWeight,
    divertedWeightKg: divertedWeight,
    circularScore: totalWeight > 0 ? (divertedWeight / totalWeight) * 100 : 0,
    estRevenue,
  }

  const records: WasteRow[] = recordRows.map((r) => ({
    ...r.record,
    batchCode: r.batchCode,
    kumbungName: r.kumbungName,
  }))

  return (
    <WasteClient
      summary={summary}
      records={records}
      batchOptions={batchOptionRows}
    />
  )
}
