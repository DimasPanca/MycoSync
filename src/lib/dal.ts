import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { getSession, type SessionPayload } from './session'
import { db } from '@/db'
import { users, organizations, subscriptions } from '@/db/schema'
import { eq, and, isNull } from 'drizzle-orm'

export const verifySession = cache(async (): Promise<SessionPayload> => {
  const session = await getSession()
  if (!session) redirect('/login')
  return session
})

export const getUser = cache(async () => {
  const session = await verifySession()

  const result = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.id, session.userId),
        eq(users.isActive, true),
        isNull(users.deletedAt)
      )
    )
    .limit(1)

  return result[0] ?? null
})

export const getOrganization = cache(async () => {
  const session = await verifySession()

  const result = await db
    .select()
    .from(organizations)
    .where(
      and(
        eq(organizations.id, session.organizationId),
        isNull(organizations.deletedAt)
      )
    )
    .limit(1)

  return result[0] ?? null
})

export const getSubscription = cache(async () => {
  const session = await verifySession()

  const result = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, session.organizationId))
    .limit(1)

  return result[0] ?? null
})

export async function requireRole(
  allowed: SessionPayload['role'][]
): Promise<SessionPayload> {
  const session = await verifySession()
  if (!allowed.includes(session.role)) redirect('/dashboard')
  return session
}
