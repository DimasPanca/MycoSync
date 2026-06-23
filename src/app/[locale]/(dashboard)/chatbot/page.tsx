import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { subscriptions } from '@/db/schema'
import { ChatbotPageClient } from '@/components/ai/chatbot-page-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('chatbot')
  return { title: t('title') }
}

type Props = { params: Promise<{ locale: string }> }

export default async function ChatbotPage({ params }: Props) {
  const { locale } = await params
  const session = await verifySession()

  const [sub] = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, session.organizationId))
    .limit(1)

  return <ChatbotPageClient tier={sub?.tier ?? 'starter'} locale={locale} />
}
