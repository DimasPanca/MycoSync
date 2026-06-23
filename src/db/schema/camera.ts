import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  jsonb,
  pgEnum,
} from 'drizzle-orm/pg-core'
import { kumbung } from './kumbung'
import { batches } from './batches'

export const snapshotTriggerEnum = pgEnum('snapshot_trigger', [
  'scheduled',
  'manual',
  'alert_triggered',
])

export type CVResultDetection = {
  label: string
  confidence: number
  boundingBox?: { x: number; y: number; width: number; height: number }
}

export type CVResult = {
  modelVersion: string
  analyzedAt: string
  detections: CVResultDetection[]
  overallConfidence: number
  recommendation?: string
  anomalyDetected: boolean
}

export const cameraSnapshots = pgTable('camera_snapshots', {
  id: uuid('id').primaryKey().defaultRandom(),
  kumbungId: uuid('kumbung_id')
    .references(() => kumbung.id, { onDelete: 'cascade' })
    .notNull(),
  batchId: uuid('batch_id').references(() => batches.id, { onDelete: 'set null' }),
  imageUrl: text('image_url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  trigger: snapshotTriggerEnum('trigger').notNull().default('scheduled'),
  cvResult: jsonb('cv_result').$type<CVResult>(),
  growthStageDetected: text('growth_stage_detected'),
  contaminationScore: numeric('contamination_score', { precision: 5, scale: 4 }),
  capturedAt: timestamp('captured_at').defaultNow().notNull(),
  processedAt: timestamp('processed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export type CameraSnapshot = typeof cameraSnapshots.$inferSelect
export type NewCameraSnapshot = typeof cameraSnapshots.$inferInsert
export type SnapshotTrigger = (typeof snapshotTriggerEnum.enumValues)[number]
