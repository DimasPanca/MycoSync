import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { subscriptions } from '@/db/schema'
import { CameraClient } from '@/components/camera/camera-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('camera')
  return { title: t('title') }
}

type Props = { params: Promise<{ locale: string }> }

export default async function CameraPage({ params }: Props) {
  const { locale } = await params
  const session = await verifySession()

  const [sub] = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, session.organizationId))
    .limit(1)

  return <CameraClient tier={sub?.tier ?? 'starter'} locale={locale} />
}
