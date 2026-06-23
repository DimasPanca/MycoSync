'use server'

import { revalidatePath } from 'next/cache'
import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { getLocale } from 'next-intl/server'
import { db } from '@/db'
import { users, type NotificationPrefs } from '@/db/schema'
import { verifySession } from '@/lib/dal'

export type SettingsResult =
  | { success: true }
  | { success: false; error: string }

export async function updateProfileAction(input: {
  name: string
  phone?: string
}): Promise<SettingsResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const name = input.name?.trim()
  if (!name) return { success: false, error: 'Name is required' }

  await db
    .update(users)
    .set({ name, phone: input.phone?.trim() || null, updatedAt: new Date() })
    .where(eq(users.id, session.userId))

  revalidatePath(`/${locale}/settings`)
  return { success: true }
}

export async function changePasswordAction(input: {
  currentPassword: string
  newPassword: string
}): Promise<SettingsResult> {
  const session = await verifySession()

  if (!input.newPassword || input.newPassword.length < 8) {
    return { success: false, error: 'New password must be at least 8 characters' }
  }

  const [user] = await db
    .select({ password: users.password })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1)

  if (!user) return { success: false, error: 'User not found' }

  const match = await bcrypt.compare(input.currentPassword, user.password)
  if (!match) return { success: false, error: 'Current password is incorrect' }

  const hashed = await bcrypt.hash(input.newPassword, 12)
  await db.update(users).set({ password: hashed, updatedAt: new Date() }).where(eq(users.id, session.userId))

  return { success: true }
}

export async function updateNotificationPrefsAction(prefs: NotificationPrefs): Promise<SettingsResult> {
  const session = await verifySession()
  const locale = await getLocale()

  await db
    .update(users)
    .set({ notificationPrefs: prefs, updatedAt: new Date() })
    .where(eq(users.id, session.userId))

  revalidatePath(`/${locale}/settings`)
  return { success: true }
}

export async function updateLocalePreferenceAction(preferredLocale: string): Promise<SettingsResult> {
  const session = await verifySession()
  if (!['en', 'id'].includes(preferredLocale)) {
    return { success: false, error: 'Invalid locale' }
  }

  await db
    .update(users)
    .set({ preferredLocale, updatedAt: new Date() })
    .where(eq(users.id, session.userId))

  return { success: true }
}
