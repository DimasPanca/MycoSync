import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { eq, and, isNull, inArray, desc } from 'drizzle-orm'
import { verifySession } from '@/lib/dal'
import { db } from '@/db'
import { users, kumbung, kumbungAssignments, subscriptions } from '@/db/schema'
import { AdminClient } from '@/components/admin/admin-client'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin')
  return { title: t('title') }
}

type Props = { params: Promise<{ locale: string }> }

export default async function AdminPage({ params }: Props) {
  const { locale } = await params
  const session = await verifySession()

  // Admin panel is restricted to managers
  if (session.role !== 'admin' && session.role !== 'group_manager') {
    redirect(`/${locale}/dashboard`)
  }

  const [userRows, kumbungRows, sub] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(and(eq(users.organizationId, session.organizationId), isNull(users.deletedAt)))
      .orderBy(desc(users.createdAt)),
    db
      .select({ id: kumbung.id, name: kumbung.name, location: kumbung.location })
      .from(kumbung)
      .where(and(eq(kumbung.organizationId, session.organizationId), isNull(kumbung.deletedAt)))
      .orderBy(kumbung.name),
    db
      .select({ tier: subscriptions.tier })
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, session.organizationId))
      .limit(1),
  ])

  const kumbungIds = kumbungRows.map((k) => k.id)
  const assignments =
    kumbungIds.length > 0
      ? await db
          .select({ kumbungId: kumbungAssignments.kumbungId, userId: kumbungAssignments.userId })
          .from(kumbungAssignments)
          .where(inArray(kumbungAssignments.kumbungId, kumbungIds))
      : []

  return (
    <AdminClient
      locale={locale}
      currentUserId={session.userId}
      isAdmin={session.role === 'admin'}
      users={userRows.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
      kumbung={kumbungRows}
      assignments={assignments}
      currentTier={sub[0]?.tier ?? 'starter'}
    />
  )
}
