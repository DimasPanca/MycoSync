import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core'
import { organizations } from './organizations'
import { subscriptionTierEnum } from './subscriptions'

export const kumbungPackageTierEnum = subscriptionTierEnum

export const kumbung = pgTable('kumbung', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description'),
  location: text('location'),
  deviceId: text('device_id').unique(),
  mqttTopicPrefix: text('mqtt_topic_prefix'),
  packageTier: kumbungPackageTierEnum('package_tier').notNull().default('starter'),
  isActive: boolean('is_active').default(true).notNull(),
  isOnline: boolean('is_online').default(false).notNull(),
  lastSeenAt: timestamp('last_seen_at'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
})

export const actuatorStatus = pgTable('actuator_status', {
  id: uuid('id').primaryKey().defaultRandom(),
  kumbungId: uuid('kumbung_id')
    .references(() => kumbung.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  fogger: boolean('fogger').default(false).notNull(),
  fan: boolean('fan').default(false).notNull(),
  exhaust: boolean('exhaust').default(false).notNull(),
  light: boolean('light').default(false).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export type Kumbung = typeof kumbung.$inferSelect
export type NewKumbung = typeof kumbung.$inferInsert
export type ActuatorStatus = typeof actuatorStatus.$inferSelect
