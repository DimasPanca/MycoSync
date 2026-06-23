import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Plus } from 'lucide-react'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { kumbung, actuatorStatus, subscriptions } from '@/db/schema'
import { eq, and, isNull } from 'drizzle-orm'
import { attachKumbungStatus } from '@/lib/kumbung-status'
import { Button } from '@/components/ui/button'
import { KumbungList } from '@/components/kumbung/kumbung-list'
import { TIER_FEATURES } from '@/db/schema'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('kumbung')
  return { title: t('title') }
}

export default async function KumbungPage() {
  const session = await verifySession()
  const t = await getTranslations('kumbung')
  const orgId = session.organizationId

  const [kumbungList, sub] = await Promise.all([
    db
      .select()
      .from(kumbung)
      .where(and(eq(kumbung.organizationId, orgId), isNull(kumbung.deletedAt)))
      .orderBy(kumbung.name),

    db
      .select({ tier: subscriptions.tier })
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, orgId))
      .limit(1),
  ])

  const tier = sub[0]?.tier ?? 'starter'
  const maxKumbung = TIER_FEATURES[tier].maxKumbung
  const canAdd = kumbungList.length < maxKumbung

  const kumbungWithStatus = await attachKumbungStatus(kumbungList)

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
          <p className="text-sm text-neutral-500 mt-0.5">
            {kumbungList.length} / {maxKumbung} kumbung
          </p>
        </div>
        {canAdd && (
          <Button asChild>
            <Link href="kumbung/new">
              <Plus className="h-4 w-4" />
              {t('add')}
            </Link>
          </Button>
        )}
      </div>

      <KumbungList kumbungList={kumbungWithStatus} />
    </div>
  )
}
