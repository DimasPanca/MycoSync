import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq, and, isNull } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { subscriptions, kumbung } from '@/db/schema'
import { formatDate } from '@/lib/utils'
import { BillingClient } from '@/components/billing/billing-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('billing')
  return { title: t('title') }
}

export default async function BillingPage() {
  const session = await verifySession()

  const [subRows, kumbungRows] = await Promise.all([
    db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, session.organizationId))
      .limit(1),
    db
      .select({ id: kumbung.id })
      .from(kumbung)
      .where(and(eq(kumbung.organizationId, session.organizationId), isNull(kumbung.deletedAt))),
  ])

  const sub = subRows[0]

  return (
    <BillingClient
      currentTier={sub?.tier ?? 'starter'}
      status={sub?.status ?? 'trial'}
      kumbungUsed={kumbungRows.length}
      trialEndsAt={sub?.trialEndsAt ? formatDate(sub.trialEndsAt) : null}
      canManage={session.role === 'admin'}
    />
  )
}
