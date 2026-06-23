import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import {
  kumbung as kumbungTable,
  batches as batchesTable,
  harvestLogs,
  alerts as alertsTable,
} from '@/db/schema'
import { eq, and, isNull, desc, gte, sql } from 'drizzle-orm'
import { attachKumbungStatus } from '@/lib/kumbung-status'
import { DashboardStats } from '@/components/dashboard/stats'
import { DashboardKumbungGrid } from '@/components/dashboard/kumbung-grid'
import { DashboardRecentAlerts } from '@/components/dashboard/recent-alerts'
import { DashboardQuickActions } from '@/components/dashboard/quick-actions'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('dashboard')
  return { title: t('title') }
}

export default async function DashboardPage() {
  const session = await verifySession()
  const t = await getTranslations('dashboard')
  const orgId = session.organizationId

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [kumbungList, activeBatches, todayHarvest, openAlerts] = await Promise.all([
    db
      .select()
      .from(kumbungTable)
      .where(and(eq(kumbungTable.organizationId, orgId), isNull(kumbungTable.deletedAt)))
      .orderBy(kumbungTable.name),

    db
      .select({ id: batchesTable.id })
      .from(batchesTable)
      .where(
        and(
          eq(batchesTable.organizationId, orgId),
          isNull(batchesTable.deletedAt),
          sql`${batchesTable.currentStage} NOT IN ('completed', 'failed')`
        )
      ),

    db
      .select({
        totalKg: sql<string>`COALESCE(SUM(${harvestLogs.weightKg}), 0)`,
      })
      .from(harvestLogs)
      .where(
        and(
          eq(harvestLogs.organizationId, orgId),
          gte(harvestLogs.harvestedAt, today)
        )
      ),

    db
      .select()
      .from(alertsTable)
      .where(
        and(
          eq(alertsTable.organizationId, orgId),
          eq(alertsTable.isResolved, false)
        )
      )
      .orderBy(desc(alertsTable.createdAt))
      .limit(5),
  ])

  const kumbungWithStatus = await attachKumbungStatus(kumbungList)

  const stats = {
    totalKumbung: kumbungList.length,
    onlineKumbung: kumbungList.filter((k) => k.isOnline).length,
    activeBatches: activeBatches.length,
    todayHarvestKg: parseFloat(todayHarvest[0]?.totalKg ?? '0'),
    openAlerts: openAlerts.length,
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <p className="text-sm text-neutral-500 mt-1">
          {t('welcome', { name: session.email.split('@')[0] })}
        </p>
      </div>

      <DashboardStats stats={stats} />
      <DashboardQuickActions />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DashboardKumbungGrid kumbung={kumbungWithStatus} />
        </div>
        <div>
          <DashboardRecentAlerts alerts={openAlerts} />
        </div>
      </div>
    </div>
  )
}
