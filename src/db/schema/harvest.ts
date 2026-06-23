import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  pgEnum,
} from 'drizzle-orm/pg-core'
import { organizations } from './organizations'
import { kumbung } from './kumbung'
import { batches } from './batches'
import { users } from './users'

export const harvestQualityEnum = pgEnum('harvest_quality', [
  'grade_a',
  'grade_b',
  'grade_c',
  'rejected',
])

export const harvestLogs = pgTable('harvest_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  kumbungId: uuid('kumbung_id')
    .references(() => kumbung.id, { onDelete: 'cascade' })
    .notNull(),
  batchId: uuid('batch_id')
    .references(() => batches.id, { onDelete: 'cascade' })
    .notNull(),
  harvestNumber: integer('harvest_number').notNull().default(1),
  weightKg: numeric('weight_kg', { precision: 8, scale: 3 }).notNull(),
  quality: harvestQualityEnum('quality').notNull().default('grade_a'),
  pricePerKg: numeric('price_per_kg', { precision: 10, scale: 2 }),
  notes: text('notes'),
  harvestedBy: uuid('harvested_by').references(() => users.id),
  harvestedAt: timestamp('harvested_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export type HarvestLog = typeof harvestLogs.$inferSelect
export type NewHarvestLog = typeof harvestLogs.$inferInsert
export type HarvestQuality = (typeof harvestQualityEnum.enumValues)[number]
