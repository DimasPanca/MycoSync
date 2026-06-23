import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { eq } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { subscriptions, TIER_FEATURES } from '@/db/schema'
import { getReportData, recentMonthOptions } from '@/lib/reports'
import { ReportsClient } from '@/components/reports/reports-client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Lock } from 'lucide-react'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('reports')
  return { title: t('title') }
}

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ month?: string }>
}

export default async function ReportsPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { month } = await searchParams
  const session = await verifySession()
  const t = await getTranslations('reports')

  const [sub] = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, session.organizationId))
    .limit(1)

  const tier = sub?.tier ?? 'starter'

  if (!TIER_FEATURES[tier].hasAdvancedReports) {
    return (
      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-neutral-900 mb-5">{t('title')}</h1>
        <Card>
          <CardContent className="py-14 flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-brand-500" />
            </div>
            <p className="text-sm text-neutral-500 max-w-sm mb-5">{t('lockedMessage')}</p>
            <Button asChild>
              <Link href={`/${locale}/billing`}>Upgrade Plan</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const report = await getReportData(session.organizationId, month)

  return <ReportsClient report={report} monthOptions={recentMonthOptions()} />
}
