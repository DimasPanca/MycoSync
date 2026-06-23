import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Plus } from 'lucide-react'
import { eq, and, isNull, desc } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { batches, kumbung } from '@/db/schema'
import { Button } from '@/components/ui/button'
import { BatchList, type BatchWithKumbung } from '@/components/batches/batch-list'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('batches')
  return { title: t('title') }
}

export default async function BatchesPage() {
  const session = await verifySession()
  const t = await getTranslations('batches')

  const rows = await db
    .select({ batch: batches, kumbungName: kumbung.name })
    .from(batches)
    .leftJoin(kumbung, eq(batches.kumbungId, kumbung.id))
    .where(and(eq(batches.organizationId, session.organizationId), isNull(batches.deletedAt)))
    .orderBy(desc(batches.startedAt))
    .limit(200)

  const items: BatchWithKumbung[] = rows.map((r) => ({ ...r.batch, kumbungName: r.kumbungName }))

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <Button asChild>
          <Link href="batches/new">
            <Plus className="h-4 w-4" />
            {t('add')}
          </Link>
        </Button>
      </div>

      <BatchList batches={items} />
    </div>
  )
}
