import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { KumbungForm } from '@/components/kumbung/kumbung-form'

export const metadata: Metadata = { title: 'Add Kumbung' }

export default async function NewKumbungPage() {
  const t = await getTranslations('kumbung')
  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900 mb-6">{t('add')}</h1>
      <KumbungForm mode="create" />
    </div>
  )
}
