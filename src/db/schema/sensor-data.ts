import {
  pgTable,
  uuid,
  timestamp,
  numeric,
  integer,
  bigserial,
  jsonb,
  index,
} from 'drizzle-orm/pg-core'
import { kumbung } from './kumbung'

export const sensorData = pgTable(
  'sensor_data',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    kumbungId: uuid('kumbung_id')
      .references(() => kumbung.id, { onDelete: 'cascade' })
      .notNull(),
    temperature: numeric('temperature', { precision: 5, scale: 2 }),
    humidity: numeric('humidity', { precision: 5, scale: 2 }),
    co2Ppm: integer('co2_ppm'),
    moisture: numeric('moisture', { precision: 5, scale: 2 }),
    rawData: jsonb('raw_data'),
    recordedAt: timestamp('recorded_at').defaultNow().notNull(),
  },
  (table) => [
    index('sensor_data_kumbung_recorded_idx').on(table.kumbungId, table.recordedAt),
  ]
)

export type SensorData = typeof sensorData.$inferSelect
export type NewSensorData = typeof sensorData.$inferInsert

export type SensorReading = {
  temperature?: number | null
  humidity?: number | null
  co2Ppm?: number | null
  moisture?: number | null
  recordedAt: string
}

// Optimal ranges for oyster mushroom cultivation
export const SENSOR_THRESHOLDS = {
  incubation: {
    temperature: { min: 22, max: 28 },
    humidity: { min: 70, max: 85 },
    co2Ppm: { min: 0, max: 3000 },
    moisture: { min: 60, max: 65 },
  },
  fruiting: {
    temperature: { min: 24, max: 28 },
    humidity: { min: 80, max: 95 },
    co2Ppm: { min: 0, max: 1200 },
    moisture: { min: 60, max: 65 },
  },
} as const
