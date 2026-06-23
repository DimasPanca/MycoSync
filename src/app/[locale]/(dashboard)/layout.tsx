export const dynamic = 'force-dynamic'

import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { organizations, subscriptions, alerts as alertsTable } from '@/db/schema'
import { eq, and, isNull } from 'drizzle-orm'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav'
import { Toaster } from '@/components/ui/toaster'
import { ChatbotWidget } from '@/components/ai/chatbot-widget'
import { PageTransition } from '@/components/layout/page-transition'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export default async function DashboardLayout({ children, params }: Props) {
  const { locale } = await params
  const session = await verifySession()

  const [org, sub, openAlertsResult] = await Promise.all([
    db
      .select({ name: organizations.name })
      .from(organizations)
      .where(and(eq(organizations.id, session.organizationId), isNull(organizations.deletedAt)))
      .limit(1),

    db
      .select({ tier: subscriptions.tier })
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, session.organizationId))
      .limit(1),

    db
      .select({ id: alertsTable.id })
      .from(alertsTable)
      .where(
        and(
          eq(alertsTable.organizationId, session.organizationId),
          eq(alertsTable.isResolved, false)
        )
      ),
  ])

  const orgName = org[0]?.name ?? 'My Organization'
  const tier = sub[0]?.tier ?? 'starter'
  const openAlertCount = openAlertsResult.length

  return (
    <Toaster>
      <div className="flex h-screen overflow-hidden">
        <Sidebar locale={locale} tier={tier} role={session.role} />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Header
            locale={locale}
            userName={session.email.split('@')[0]}
            orgName={orgName}
            openAlertCount={openAlertCount}
          />
          <main className="flex-1 overflow-y-auto bg-neutral-50 pb-16 lg:pb-0">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
      </div>
      <MobileBottomNav locale={locale} />
      <ChatbotWidget tier={tier} locale={locale} />
    </Toaster>
  )
}
