import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { alerts, kumbung } from '@/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { AlertsClient, type AlertWithKumbung } from '@/components/alerts/alerts-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('alerts')
  return { title: t('title') }
}

export default async function AlertsPage() {
  const session = await verifySession()
  const orgId = session.organizationId

  // Join alerts with kumbung name
  const rows = await db
    .select({
      alert: alerts,
      kumbungName: kumbung.name,
    })
    .from(alerts)
    .leftJoin(kumbung, eq(alerts.kumbungId, kumbung.id))
    .where(eq(alerts.organizationId, orgId))
    .orderBy(desc(alerts.createdAt))
    .limit(100)

  const items: AlertWithKumbung[] = rows.map((r) => ({
    ...r.alert,
    kumbungName: r.kumbungName,
    // Drizzle returns Date objects; serialize for client component
    createdAt: r.alert.createdAt,
    resolvedAt: r.alert.resolvedAt,
  }))

  return <AlertsClient alerts={items} />
}
