import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  pgEnum,
} from 'drizzle-orm/pg-core'
import { organizations } from './organizations'
import { kumbung } from './kumbung'
import { batches } from './batches'
import { users } from './users'

export const wasteRouteEnum = pgEnum('waste_route', [
  'compost',
  'animal_feed',
  'biomass',
  'landfill',
  'other',
])

export const wasteRecords = pgTable('waste_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  kumbungId: uuid('kumbung_id')
    .references(() => kumbung.id, { onDelete: 'set null' }),
  batchId: uuid('batch_id')
    .references(() => batches.id, { onDelete: 'set null' }),
  wasteType: text('waste_type').notNull(),
  weightKg: numeric('weight_kg', { precision: 8, scale: 3 }).notNull(),
  route: wasteRouteEnum('route').notNull(),
  disposalPartner: text('disposal_partner'),
  notes: text('notes'),
  recordedBy: uuid('recorded_by').references(() => users.id),
  disposedAt: timestamp('disposed_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export type WasteRecord = typeof wasteRecords.$inferSelect
export type NewWasteRecord = typeof wasteRecords.$inferInsert
export type WasteRoute = (typeof wasteRouteEnum.enumValues)[number]
