import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { eq } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { users, DEFAULT_NOTIFICATION_PREFS } from '@/db/schema'
import { SettingsClient } from '@/components/settings/settings-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('settings')
  return { title: t('title') }
}

type Props = { params: Promise<{ locale: string }> }

export default async function SettingsPage({ params }: Props) {
  const { locale } = await params
  const session = await verifySession()

  const [user] = await db
    .select({
      name: users.name,
      email: users.email,
      phone: users.phone,
      notificationPrefs: users.notificationPrefs,
      preferredLocale: users.preferredLocale,
    })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1)

  return (
    <SettingsClient
      locale={locale}
      profile={{ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '' }}
      notificationPrefs={user?.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS}
    />
  )
}
