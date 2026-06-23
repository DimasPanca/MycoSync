import { pgTable, uuid, text, timestamp, pgEnum } from 'drizzle-orm/pg-core'
import { organizations } from './organizations'

export const subscriptionTierEnum = pgEnum('subscription_tier', [
  'starter',
  'smart',
  'pro',
])

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'active',
  'inactive',
  'trial',
  'expired',
  'cancelled',
])

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  tier: subscriptionTierEnum('tier').notNull().default('starter'),
  status: subscriptionStatusEnum('status').notNull().default('trial'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at'),
  trialEndsAt: timestamp('trial_ends_at'),
  stripeSubscriptionId: text('stripe_subscription_id'),
  stripeCustomerId: text('stripe_customer_id'),
  stripePriceId: text('stripe_price_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export type Subscription = typeof subscriptions.$inferSelect
export type NewSubscription = typeof subscriptions.$inferInsert
export type SubscriptionTier = (typeof subscriptionTierEnum.enumValues)[number]
export type SubscriptionStatus = (typeof subscriptionStatusEnum.enumValues)[number]

export const TIER_FEATURES = {
  starter: {
    maxKumbung: 5,
    hasAI: false,
    hasComputerVision: false,
    hasChatbot: false,
    hasAdvancedReports: false,
    dataRetentionDays: 90,
    priceMonthly: 0,
    stripePriceEnv: null,
  },
  smart: {
    maxKumbung: 10,
    hasAI: true,
    hasComputerVision: false,
    hasChatbot: true,
    hasAdvancedReports: true,
    dataRetentionDays: 365,
    priceMonthly: 29,
    stripePriceEnv: 'STRIPE_PRICE_SMART',
  },
  pro: {
    maxKumbung: 20,
    hasAI: true,
    hasComputerVision: true,
    hasChatbot: true,
    hasAdvancedReports: true,
    dataRetentionDays: 365,
    priceMonthly: 79,
    stripePriceEnv: 'STRIPE_PRICE_PRO',
  },
} as const

export const TIER_ORDER = ['starter', 'smart', 'pro'] as const
