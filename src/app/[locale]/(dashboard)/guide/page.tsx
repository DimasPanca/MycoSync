import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { GuideClient } from '@/components/guide/guide-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('nav')
  return { title: t('guide') }
}

export default function GuidePage() {
  return <GuideClient />
}
