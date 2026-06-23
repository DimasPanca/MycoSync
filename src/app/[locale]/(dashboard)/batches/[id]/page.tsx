import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { eq, and, isNull, asc, desc } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { batches, kumbung, batchStageLogs, checklists, harvestLogs } from '@/db/schema'
import { BatchDetailClient } from '@/components/batches/batch-detail-client'

type Props = { params: Promise<{ locale: string; id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const session = await verifySession()
  const rows = await db
    .select({ code: batches.batchCode })
    .from(batches)
    .where(and(eq(batches.id, id), eq(batches.organizationId, session.organizationId)))
    .limit(1)
  return { title: rows[0]?.code ?? 'Batch' }
}

export default async function BatchDetailPage({ params }: Props) {
  const { id } = await params
  const session = await verifySession()

  const batchRows = await db
    .select({ batch: batches, kumbungName: kumbung.name })
    .from(batches)
    .leftJoin(kumbung, eq(batches.kumbungId, kumbung.id))
    .where(
      and(
        eq(batches.id, id),
        eq(batches.organizationId, session.organizationId),
        isNull(batches.deletedAt)
      )
    )
    .limit(1)

  const row = batchRows[0]
  if (!row) notFound()

  const [stageLogs, checklistRows, harvestRows] = await Promise.all([
    db
      .select()
      .from(batchStageLogs)
      .where(eq(batchStageLogs.batchId, id))
      .orderBy(asc(batchStageLogs.startedAt)),

    db.select().from(checklists).where(eq(checklists.batchId, id)),

    db
      .select()
      .from(harvestLogs)
      .where(eq(harvestLogs.batchId, id))
      .orderBy(desc(harvestLogs.harvestedAt)),
  ])

  return (
    <BatchDetailClient
      batch={row.batch}
      kumbungName={row.kumbungName}
      stageLogs={stageLogs}
      checklists={checklistRows}
      harvests={harvestRows}
    />
  )
}
