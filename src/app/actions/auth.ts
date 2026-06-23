'use server'

import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { eq, and, isNull } from 'drizzle-orm'
import { db } from '@/db'
import { users, organizations, subscriptions } from '@/db/schema'
import { createSession, deleteSession } from '@/lib/session'
import { getLocale } from 'next-intl/server'

export type AuthResult =
  | { success: true }
  | { success: false; error: string }

export async function loginAction(formData: FormData): Promise<AuthResult> {
  const email = formData.get('email')?.toString().toLowerCase().trim()
  const password = formData.get('password')?.toString()

  if (!email || !password) {
    return { success: false, error: 'Email and password are required' }
  }

  const result = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), isNull(users.deletedAt)))
    .limit(1)

  const user = result[0]

  if (!user || !user.isActive) {
    return { success: false, error: 'Invalid email or password' }
  }

  const passwordMatch = await bcrypt.compare(password, user.password)
  if (!passwordMatch) {
    return { success: false, error: 'Invalid email or password' }
  }

  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, user.id))

  await createSession({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
    email: user.email,
  })

  const locale = await getLocale()
  redirect(`/${locale}/dashboard`)
}

export type RegisterData = {
  organizationName: string
  name: string
  email: string
  password: string
}

export async function registerAction(formData: FormData): Promise<AuthResult> {
  const orgName = formData.get('organizationName')?.toString().trim()
  const name = formData.get('name')?.toString().trim()
  const email = formData.get('email')?.toString().toLowerCase().trim()
  const password = formData.get('password')?.toString()

  if (!orgName || !name || !email || !password) {
    return { success: false, error: 'All fields are required' }
  }

  if (password.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters' }
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (existing.length > 0) {
    return { success: false, error: 'An account with this email already exists' }
  }

  const slug = orgName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)

  const uniqueSlug = `${slug}-${Date.now().toString(36)}`

  const [org] = await db
    .insert(organizations)
    .values({ name: orgName, slug: uniqueSlug })
    .returning()

  await db.insert(subscriptions).values({
    organizationId: org.id,
    tier: 'starter',
    status: 'trial',
    trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
  })

  const hashedPassword = await bcrypt.hash(password, 12)

  const [user] = await db
    .insert(users)
    .values({
      organizationId: org.id,
      email,
      password: hashedPassword,
      name,
      role: 'admin',
    })
    .returning()

  await createSession({
    userId: user.id,
    organizationId: org.id,
    role: user.role,
    email: user.email,
  })

  const locale = await getLocale()
  redirect(`/${locale}/dashboard`)
}

export async function logoutAction(): Promise<void> {
  await deleteSession()
  const locale = await getLocale()
  redirect(`/${locale}/login`)
}
