'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { getLocale } from 'next-intl/server'
import { db } from '@/db'
import { subscriptions, TIER_FEATURES, type SubscriptionTier } from '@/db/schema'
import { verifySession } from '@/lib/dal'

export type ChangePlanResult =
  | { success: true; mode: 'instant' | 'checkout'; checkoutUrl?: string }
  | { success: false; error: string }

const VALID_TIERS: SubscriptionTier[] = ['starter', 'smart', 'pro']

/**
 * Change the organization's subscription tier (admin only).
 *
 * Stripe seam: when STRIPE_SECRET_KEY and the target tier's Stripe price env are
 * configured, this creates a Stripe Checkout session (test mode) and returns its
 * URL for redirect. Otherwise it switches the tier instantly — the demo path,
 * so plan gating is fully exercisable without live Stripe keys.
 */
export async function changePlanAction(tier: SubscriptionTier): Promise<ChangePlanResult> {
  const session = await verifySession()
  if (session.role !== 'admin') {
    return { success: false, error: 'Only admins can change the subscription plan.' }
  }
  if (!VALID_TIERS.includes(tier)) {
    return { success: false, error: 'Invalid plan' }
  }

  const locale = await getLocale()
  const feature = TIER_FEATURES[tier]
  const stripeKey = process.env.STRIPE_SECRET_KEY
  const priceId = feature.stripePriceEnv ? process.env[feature.stripePriceEnv] : undefined

  // ── Stripe Checkout (test mode) — only when fully configured ──
  if (stripeKey && stripeKey !== 'sk_test_' && priceId) {
    const checkoutUrl = await createStripeCheckout(stripeKey, priceId, session.organizationId, locale)
    if (checkoutUrl) {
      return { success: true, mode: 'checkout', checkoutUrl }
    }
    // fall through to instant switch if Stripe call failed
  }

  // ── Demo path: instant tier switch ──
  await db
    .update(subscriptions)
    .set({ tier, status: 'active', updatedAt: new Date() })
    .where(eq(subscriptions.organizationId, session.organizationId))

  revalidatePath(`/${locale}/billing`)
  revalidatePath(`/${locale}/admin`)
  revalidatePath(`/${locale}`, 'layout')
  return { success: true, mode: 'instant' }
}

/** Calls Stripe REST API directly (no SDK) to create a Checkout session. */
async function createStripeCheckout(
  secretKey: string,
  priceId: string,
  orgId: string,
  locale: string
): Promise<string | null> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const body = new URLSearchParams({
    mode: 'subscription',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    success_url: `${appUrl}/${locale}/billing?status=success`,
    cancel_url: `${appUrl}/${locale}/billing?status=cancel`,
    client_reference_id: orgId,
  })

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    })
    if (!res.ok) return null
    const data = (await res.json()) as { url?: string }
    return data.url ?? null
  } catch {
    return null
  }
}
