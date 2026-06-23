'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { eq, and, isNull } from 'drizzle-orm'
import { db } from '@/db'
import { kumbung, actuatorStatus, subscriptions } from '@/db/schema'
import { verifySession } from '@/lib/dal'
import { getLocale } from 'next-intl/server'
import { TIER_FEATURES } from '@/db/schema'

export type KumbungActionResult =
  | { success: true; id: string }
  | { success: false; error: string }

export async function createKumbungAction(formData: FormData): Promise<KumbungActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const name = formData.get('name')?.toString().trim()
  const description = formData.get('description')?.toString().trim() || null
  const location = formData.get('location')?.toString().trim() || null
  const deviceId = formData.get('deviceId')?.toString().trim() || null

  if (!name) return { success: false, error: 'Name is required' }

  // Check tier limit
  const [sub, existing] = await Promise.all([
    db
      .select({ tier: subscriptions.tier })
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, session.organizationId))
      .limit(1),
    db
      .select({ id: kumbung.id })
      .from(kumbung)
      .where(
        and(
          eq(kumbung.organizationId, session.organizationId),
          isNull(kumbung.deletedAt)
        )
      ),
  ])

  const tier = sub[0]?.tier ?? 'starter'
  const maxKumbung = TIER_FEATURES[tier].maxKumbung

  if (existing.length >= maxKumbung) {
    return {
      success: false,
      error: `Your ${tier} plan supports up to ${maxKumbung} kumbung. Please upgrade to add more.`,
    }
  }

  // Build MQTT topic prefix
  const mqttTopicPrefix = deviceId
    ? `mycosync/${session.organizationId}/kumbung/${deviceId}`
    : null

  const [newKumbung] = await db
    .insert(kumbung)
    .values({
      organizationId: session.organizationId,
      name,
      description,
      location,
      deviceId,
      mqttTopicPrefix,
      packageTier: tier,
    })
    .returning()

  // Create default actuator status row
  await db.insert(actuatorStatus).values({
    kumbungId: newKumbung.id,
    fogger: false,
    fan: false,
    exhaust: false,
    light: false,
  })

  revalidatePath(`/${locale}/kumbung`)
  redirect(`/${locale}/kumbung/${newKumbung.id}`)
}

export async function updateKumbungAction(
  kumbungId: string,
  formData: FormData
): Promise<KumbungActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const name = formData.get('name')?.toString().trim()
  const description = formData.get('description')?.toString().trim() || null
  const location = formData.get('location')?.toString().trim() || null

  if (!name) return { success: false, error: 'Name is required' }

  const existing = await db
    .select({ id: kumbung.id })
    .from(kumbung)
    .where(
      and(
        eq(kumbung.id, kumbungId),
        eq(kumbung.organizationId, session.organizationId),
        isNull(kumbung.deletedAt)
      )
    )
    .limit(1)

  if (existing.length === 0) return { success: false, error: 'Kumbung not found' }

  await db
    .update(kumbung)
    .set({ name, description, location, updatedAt: new Date() })
    .where(eq(kumbung.id, kumbungId))

  revalidatePath(`/${locale}/kumbung`)
  revalidatePath(`/${locale}/kumbung/${kumbungId}`)

  return { success: true, id: kumbungId }
}

export async function deleteKumbungAction(kumbungId: string): Promise<KumbungActionResult> {
  const session = await verifySession()
  const locale = await getLocale()

  const existing = await db
    .select({ id: kumbung.id })
    .from(kumbung)
    .where(
      and(
        eq(kumbung.id, kumbungId),
        eq(kumbung.organizationId, session.organizationId),
        isNull(kumbung.deletedAt)
      )
    )
    .limit(1)

  if (existing.length === 0) return { success: false, error: 'Kumbung not found' }

  // Soft delete
  await db
    .update(kumbung)
    .set({ deletedAt: new Date() })
    .where(eq(kumbung.id, kumbungId))

  revalidatePath(`/${locale}/kumbung`)
  redirect(`/${locale}/kumbung`)
}
