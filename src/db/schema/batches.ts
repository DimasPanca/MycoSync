import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core'
import { organizations } from './organizations'
import { kumbung } from './kumbung'
import { users } from './users'

export const batchStageEnum = pgEnum('batch_stage', [
  'preparation',
  'sterilization',
  'inoculation',
  'incubation',
  'fruiting',
  'completed',
  'failed',
])

export const checklistStageEnum = pgEnum('checklist_stage', [
  'preparation',
  'sterilization',
  'inoculation',
])

export const batches = pgTable('batches', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  kumbungId: uuid('kumbung_id')
    .references(() => kumbung.id, { onDelete: 'cascade' })
    .notNull(),
  batchCode: text('batch_code').notNull(),
  spawnType: text('spawn_type'),
  spawnBatchCode: text('spawn_batch_code'),
  baglogCount: integer('baglog_count'),
  currentStage: batchStageEnum('current_stage').notNull().default('preparation'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
  estimatedHarvestDate: timestamp('estimated_harvest_date'),
  notes: text('notes'),
  createdBy: uuid('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
})

export const batchStageLogs = pgTable('batch_stage_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  batchId: uuid('batch_id')
    .references(() => batches.id, { onDelete: 'cascade' })
    .notNull(),
  stage: batchStageEnum('stage').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
  temperature: numeric('temperature', { precision: 5, scale: 2 }),
  humidity: numeric('humidity', { precision: 5, scale: 2 }),
  durationHours: integer('duration_hours'),
  notes: text('notes'),
  operatorId: uuid('operator_id').references(() => users.id),
  parameters: jsonb('parameters'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export type ChecklistItem = {
  id: string
  label: string
  checked: boolean
  checkedAt?: string
  checkedBy?: string
}

export const checklists = pgTable('checklists', {
  id: uuid('id').primaryKey().defaultRandom(),
  batchId: uuid('batch_id')
    .references(() => batches.id, { onDelete: 'cascade' })
    .notNull(),
  stage: checklistStageEnum('checklist_stage').notNull(),
  items: jsonb('items').notNull().$type<ChecklistItem[]>(),
  completedAt: timestamp('completed_at'),
  operatorId: uuid('operator_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export type Batch = typeof batches.$inferSelect
export type NewBatch = typeof batches.$inferInsert
export type BatchStage = (typeof batchStageEnum.enumValues)[number]
export type BatchStageLog = typeof batchStageLogs.$inferSelect
export type Checklist = typeof checklists.$inferSelect

// Default checklists per stage
export const INOCULATION_CHECKLIST: ChecklistItem[] = [
  { id: '1', label: 'Clean hands thoroughly with soap', checked: false },
  { id: '2', label: 'Disinfect hands with 70% alcohol', checked: false },
  { id: '3', label: 'Disinfect all tools with 70% alcohol', checked: false },
  { id: '4', label: 'Verify baglog temperature < 30°C', checked: false },
  { id: '5', label: 'Check spawn quality and freshness', checked: false },
  { id: '6', label: 'Record spawn batch code', checked: false },
  { id: '7', label: 'Spray inoculation room with disinfectant', checked: false },
  { id: '8', label: 'Close doors and windows during process', checked: false },
]

export const STERILIZATION_CHECKLIST: ChecklistItem[] = [
  { id: '1', label: 'Verify substrate moisture is 60-65%', checked: false },
  { id: '2', label: 'Check baglog packing density', checked: false },
  { id: '3', label: 'Set sterilizer temperature target', checked: false },
  { id: '4', label: 'Record start time and temperature', checked: false },
  { id: '5', label: 'Maintain required duration (4-8 hours)', checked: false },
  { id: '6', label: 'Confirm end temperature reached target', checked: false },
  { id: '7', label: 'Transfer to clean cooling room', checked: false },
]
