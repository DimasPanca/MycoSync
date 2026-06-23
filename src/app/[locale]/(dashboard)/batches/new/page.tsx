import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq, and, isNull } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { kumbung } from '@/db/schema'
import { BatchForm } from '@/components/batches/batch-form'

export const metadata: Metadata = { title: 'New Batch' }

export default async function NewBatchPage() {
  const session = await verifySession()
  const t = await getTranslations('batches')

  const kumbungList = await db
    .select({ id: kumbung.id, name: kumbung.name })
    .from(kumbung)
    .where(and(eq(kumbung.organizationId, session.organizationId), isNull(kumbung.deletedAt)))
    .orderBy(kumbung.name)

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900 mb-6">{t('add')}</h1>
      <BatchForm kumbungOptions={kumbungList} />
    </div>
  )
}
