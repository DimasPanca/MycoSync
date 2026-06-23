'use server'

import { revalidatePath } from 'next/cache'
import bcrypt from 'bcryptjs'
import { eq, and, isNull } from 'drizzle-orm'
import { getLocale } from 'next-intl/server'
import { db } from '@/db'
import {
  users,
  kumbungAssignments,
  kumbung,
  type UserRole,
} from '@/db/schema'
import { verifySession } from '@/lib/dal'
import type { SessionPayload } from '@/lib/session'

export type AdminResult =
  | { success: true }
  | { success: false; error: string }

export type CreateUserResult =
  | { success: true; tempPassword?: string }
  | { success: false; error: string }

const MANAGER_ROLES: SessionPayload['role'][] = ['admin', 'group_manager']

async function requireManager(): Promise<SessionPayload | { error: string }> {
  const session = await verifySession()
  if (!MANAGER_ROLES.includes(session.role)) {
    return { error: 'You do not have permission to manage this organization.' }
  }
  return session
}

function generatePassword(): string {
  // Readable temp password: word-ish + digits
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  let out = ''
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

const VALID_ROLES: UserRole[] = ['admin', 'group_manager', 'farmer', 'operator']

/**
 * Create a farmer/operator account within the caller's organization.
 * If no password is supplied, a temporary one is generated and returned so the
 * manager can hand it to the new member.
 */
export async function createUserAction(input: {
  name: string
  email: string
  role: UserRole
  password?: string
}): Promise<CreateUserResult> {
  const session = await requireManager()
  if ('error' in session) return { success: false, error: session.error }
  const locale = await getLocale()

  const name = input.name?.trim()
  const email = input.email?.toLowerCase().trim()
  if (!name || !email) return { success: false, error: 'Name and email are required' }
  if (!VALID_ROLES.includes(input.role)) return { success: false, error: 'Invalid role' }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)
  if (existing.length > 0) {
    return { success: false, error: 'An account with this email already exists' }
  }

  const tempPassword = input.password?.trim() || generatePassword()
  if (tempPassword.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters' }
  }
  const hashed = await bcrypt.hash(tempPassword, 12)

  await db.insert(users).values({
    organizationId: session.organizationId,
    email,
    password: hashed,
    name,
    role: input.role,
  })

  revalidatePath(`/${locale}/admin`)
  return { success: true, tempPassword: input.password ? undefined : tempPassword }
}

export async function updateUserAction(input: {
  userId: string
  name: string
  role: UserRole
}): Promise<AdminResult> {
  const session = await requireManager()
  if ('error' in session) return { success: false, error: session.error }
  const locale = await getLocale()

  if (!VALID_ROLES.includes(input.role)) return { success: false, error: 'Invalid role' }

  const target = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, input.userId), eq(users.organizationId, session.organizationId), isNull(users.deletedAt)))
    .limit(1)
  if (target.length === 0) return { success: false, error: 'User not found' }

  await db
    .update(users)
    .set({ name: input.name.trim(), role: input.role, updatedAt: new Date() })
    .where(eq(users.id, input.userId))

  revalidatePath(`/${locale}/admin`)
  return { success: true }
}

export async function setUserActiveAction(userId: string, isActive: boolean): Promise<AdminResult> {
  const session = await requireManager()
  if ('error' in session) return { success: false, error: session.error }
  const locale = await getLocale()

  if (userId === session.userId) {
    return { success: false, error: 'You cannot deactivate your own account.' }
  }

  const target = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.organizationId, session.organizationId)))
    .limit(1)
  if (target.length === 0) return { success: false, error: 'User not found' }

  await db.update(users).set({ isActive, updatedAt: new Date() }).where(eq(users.id, userId))

  revalidatePath(`/${locale}/admin`)
  return { success: true }
}

export async function assignKumbungAction(kumbungId: string, userId: string): Promise<AdminResult> {
  const session = await requireManager()
  if ('error' in session) return { success: false, error: session.error }
  const locale = await getLocale()

  // Ensure both belong to caller's org
  const [k, u] = await Promise.all([
    db
      .select({ id: kumbung.id })
      .from(kumbung)
      .where(and(eq(kumbung.id, kumbungId), eq(kumbung.organizationId, session.organizationId), isNull(kumbung.deletedAt)))
      .limit(1),
    db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, userId), eq(users.organizationId, session.organizationId), isNull(users.deletedAt)))
      .limit(1),
  ])
  if (k.length === 0) return { success: false, error: 'Kumbung not found' }
  if (u.length === 0) return { success: false, error: 'User not found' }

  await db
    .insert(kumbungAssignments)
    .values({ kumbungId, userId })
    .onConflictDoNothing()

  revalidatePath(`/${locale}/admin`)
  return { success: true }
}

export async function unassignKumbungAction(kumbungId: string, userId: string): Promise<AdminResult> {
  const session = await requireManager()
  if ('error' in session) return { success: false, error: session.error }
  const locale = await getLocale()

  await db
    .delete(kumbungAssignments)
    .where(and(eq(kumbungAssignments.kumbungId, kumbungId), eq(kumbungAssignments.userId, userId)))

  revalidatePath(`/${locale}/admin`)
  return { success: true }
}
