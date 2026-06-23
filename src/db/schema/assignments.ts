import { pgTable, uuid, timestamp, unique } from 'drizzle-orm/pg-core'
import { kumbung } from './kumbung'
import { users } from './users'

/**
 * Assigns a user (operator/farmer) to a kumbung they are responsible for.
 * Many-to-many: a user can own several kumbung and a kumbung can have several
 * operators. Used by the Admin panel.
 */
export const kumbungAssignments = pgTable(
  'kumbung_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kumbungId: uuid('kumbung_id')
      .references(() => kumbung.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [unique('kumbung_user_unique').on(table.kumbungId, table.userId)]
)

export type KumbungAssignment = typeof kumbungAssignments.$inferSelect
export type NewKumbungAssignment = typeof kumbungAssignments.$inferInsert
