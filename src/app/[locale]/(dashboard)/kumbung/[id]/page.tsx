import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import {
  kumbung,
  actuatorStatus,
  batches,
  sensorData,
  subscriptions,
  cameraSnapshots,
} from '@/db/schema'
import { eq, and, isNull, desc, gte, sql } from 'drizzle-orm'
import { KumbungDetailClient } from '@/components/kumbung/detail-client'

type Props = { params: Promise<{ locale: string; id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const session = await verifySession()
  const rows = await db
    .select({ name: kumbung.name })
    .from(kumbung)
    .where(and(eq(kumbung.id, id), eq(kumbung.organizationId, session.organizationId)))
    .limit(1)
  return { title: rows[0]?.name ?? 'Kumbung' }
}

export default async function KumbungDetailPage({ params }: Props) {
  const { id } = await params
  const session = await verifySession()

  const [kumbungRows, statusRows, activeBatchRows, subRows, snapshotRows] = await Promise.all([
    db
      .select()
      .from(kumbung)
      .where(
        and(
          eq(kumbung.id, id),
          eq(kumbung.organizationId, session.organizationId),
          isNull(kumbung.deletedAt)
        )
      )
      .limit(1),

    db
      .select()
      .from(actuatorStatus)
      .where(eq(actuatorStatus.kumbungId, id))
      .limit(1),

    db
      .select()
      .from(batches)
      .where(
        and(
          eq(batches.kumbungId, id),
          isNull(batches.deletedAt),
          sql`${batches.currentStage} NOT IN ('completed', 'failed')`
        )
      )
      .orderBy(desc(batches.startedAt))
      .limit(1),

    db
      .select({ tier: subscriptions.tier })
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, session.organizationId))
      .limit(1),

    db
      .select()
      .from(cameraSnapshots)
      .where(eq(cameraSnapshots.kumbungId, id))
      .orderBy(desc(cameraSnapshots.capturedAt))
      .limit(1),
  ])

  const k = kumbungRows[0]
  if (!k) notFound()

  // Latest 24h sensor readings for the initial chart render
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const history = await db
    .select()
    .from(sensorData)
    .where(and(eq(sensorData.kumbungId, id), gte(sensorData.recordedAt, since24h)))
    .orderBy(desc(sensorData.recordedAt))
    .limit(288)

  return (
    <KumbungDetailClient
      kumbung={k}
      initialActuator={statusRows[0] ?? null}
      activeBatch={activeBatchRows[0] ?? null}
      sensorHistory={history.reverse()}
      tier={subRows[0]?.tier ?? 'starter'}
      latestSnapshot={snapshotRows[0] ?? null}
    />
  )
}
