import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  numeric,
  pgEnum,
} from 'drizzle-orm/pg-core'
import { organizations } from './organizations'
import { kumbung } from './kumbung'
import { batches } from './batches'
import { users } from './users'

export const alertTypeEnum = pgEnum('alert_type', [
  'temperature_high',
  'temperature_low',
  'humidity_high',
  'humidity_low',
  'co2_high',
  'moisture_out_of_range',
  'contamination_detected',
  'actuator_failure',
  'system_offline',
  'batch_failure',
  'custom',
])

export const alertSeverityEnum = pgEnum('alert_severity', [
  'critical',
  'warning',
  'info',
])

export const commandTypeEnum = pgEnum('command_type', [
  'fogger_on',
  'fogger_off',
  'fan_on',
  'fan_off',
  'exhaust_on',
  'exhaust_off',
  'light_on',
  'light_off',
  'custom',
])

export const commandStatusEnum = pgEnum('command_status', [
  'pending',
  'sent',
  'executed',
  'failed',
])

export const alerts = pgTable('alerts', {
  id: uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id')
    .references(() => organizations.id, { onDelete: 'cascade' })
    .notNull(),
  kumbungId: uuid('kumbung_id').references(() => kumbung.id, { onDelete: 'set null' }),
  batchId: uuid('batch_id').references(() => batches.id, { onDelete: 'set null' }),
  type: alertTypeEnum('type').notNull(),
  severity: alertSeverityEnum('severity').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  sensorValue: numeric('sensor_value', { precision: 10, scale: 3 }),
  thresholdValue: numeric('threshold_value', { precision: 10, scale: 3 }),
  recommendedAction: text('recommended_action'),
  isResolved: boolean('is_resolved').default(false).notNull(),
  resolvedAt: timestamp('resolved_at'),
  resolvedBy: uuid('resolved_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const actuatorCommands = pgTable('actuator_commands', {
  id: uuid('id').primaryKey().defaultRandom(),
  kumbungId: uuid('kumbung_id')
    .references(() => kumbung.id, { onDelete: 'cascade' })
    .notNull(),
  commandType: commandTypeEnum('command_type').notNull(),
  payload: text('payload'),
  status: commandStatusEnum('status').notNull().default('pending'),
  issuedBy: uuid('issued_by').references(() => users.id),
  sentAt: timestamp('sent_at'),
  executedAt: timestamp('executed_at'),
  errorMessage: text('error_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export type Alert = typeof alerts.$inferSelect
export type NewAlert = typeof alerts.$inferInsert
export type AlertType = (typeof alertTypeEnum.enumValues)[number]
export type AlertSeverity = (typeof alertSeverityEnum.enumValues)[number]
export type ActuatorCommand = typeof actuatorCommands.$inferSelect
export type NewActuatorCommand = typeof actuatorCommands.$inferInsert
export type CommandType = (typeof commandTypeEnum.enumValues)[number]
