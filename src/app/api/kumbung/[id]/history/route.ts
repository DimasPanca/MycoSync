import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { db } from '@/db'
import { kumbung } from '@/db/schema'
import { eq, and, isNull, sql } from 'drizzle-orm'
import { getSession } from '@/lib/session'

type Params = { params: Promise<{ id: string }> }

type Period = '24h' | '7d' | '30d'

// Bucket size (seconds) per period — keeps point count reasonable for charts
const PERIOD_CONFIG: Record<Period, { sinceMs: number; bucketSeconds: number }> = {
  '24h': { sinceMs: 24 * 60 * 60 * 1000, bucketSeconds: 15 * 60 }, // 15-min buckets → ~96 pts
  '7d': { sinceMs: 7 * 24 * 60 * 60 * 1000, bucketSeconds: 60 * 60 }, // 1-hour buckets → ~168 pts
  '30d': { sinceMs: 30 * 24 * 60 * 60 * 1000, bucketSeconds: 6 * 60 * 60 }, // 6-hour buckets → ~120 pts
}

export type HistoryPoint = {
  bucket: string
  temperature: number | null
  humidity: number | null
  co2Ppm: number | null
  moisture: number | null
}

/**
 * GET /api/kumbung/[id]/history?period=24h|7d|30d
 *
 * Returns downsampled (time-bucketed average) sensor readings for charting.
 */
export async function GET(request: NextRequest, { params }: Params) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const periodParam = (request.nextUrl.searchParams.get('period') ?? '24h') as Period
  const config = PERIOD_CONFIG[periodParam] ?? PERIOD_CONFIG['24h']

  // Verify ownership
  const owned = await db
    .select({ id: kumbung.id })
    .from(kumbung)
    .where(
      and(
        eq(kumbung.id, id),
        eq(kumbung.organizationId, session.organizationId),
        isNull(kumbung.deletedAt)
      )
    )
    .limit(1)

  if (owned.length === 0) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const since = new Date(Date.now() - config.sinceMs)
  const bucket = config.bucketSeconds

  // Time-bucket via floor(epoch / bucket) * bucket, averaging each sensor
  const result = await db.execute<{
    bucket: string
    temperature: string | null
    humidity: string | null
    co2_ppm: string | null
    moisture: string | null
  }>(sql`
    SELECT
      to_timestamp(floor(extract(epoch from recorded_at) / ${bucket}) * ${bucket}) AS bucket,
      round(avg(temperature)::numeric, 2) AS temperature,
      round(avg(humidity)::numeric, 2) AS humidity,
      round(avg(co2_ppm)::numeric, 0) AS co2_ppm,
      round(avg(moisture)::numeric, 2) AS moisture
    FROM sensor_data
    WHERE kumbung_id = ${id} AND recorded_at >= ${since}
    GROUP BY bucket
    ORDER BY bucket ASC
  `)

  const points: HistoryPoint[] = result.rows.map((row) => ({
    bucket: new Date(row.bucket).toISOString(),
    temperature: row.temperature !== null ? Number(row.temperature) : null,
    humidity: row.humidity !== null ? Number(row.humidity) : null,
    co2Ppm: row.co2_ppm !== null ? Number(row.co2_ppm) : null,
    moisture: row.moisture !== null ? Number(row.moisture) : null,
  }))

  return NextResponse.json({ period: periodParam, points })
}
