'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { SensorData } from '@/db/schema'
import type { HistoryPoint } from '@/app/api/kumbung/[id]/history/route'

type Period = '24h' | '7d' | '30d'

const PERIODS: Period[] = ['24h', '7d', '30d']

const CHART_SENSORS = [
  { key: 'temperature', color: '#f97316', label: 'Temp (°C)' },
  { key: 'humidity', color: '#3b82f6', label: 'Humidity (%)' },
  { key: 'co2Ppm', color: '#a855f7', label: 'CO₂ (ppm)' },
] as const

type Props = {
  kumbungId: string
  /** Initial 24h data rendered server-side to avoid an empty flash */
  initialHistory: SensorData[]
}

export function SensorHistoryChart({ kumbungId, initialHistory }: Props) {
  const t = useTranslations('kumbung')
  const [period, setPeriod] = React.useState<Period>('24h')
  const [loading, setLoading] = React.useState(false)
  const [activeLines, setActiveLines] = React.useState<Set<string>>(
    new Set(['temperature', 'humidity'])
  )

  // Seed with server-provided 24h data, mapped to HistoryPoint shape
  const [points, setPoints] = React.useState<HistoryPoint[]>(() =>
    initialHistory.map((row) => ({
      bucket: new Date(row.recordedAt).toISOString(),
      temperature: row.temperature ? Number(row.temperature) : null,
      humidity: row.humidity ? Number(row.humidity) : null,
      co2Ppm: row.co2Ppm ?? null,
      moisture: row.moisture ? Number(row.moisture) : null,
    }))
  )

  async function loadPeriod(p: Period) {
    setPeriod(p)
    if (p === '24h' && points.length > 0 && period === '24h') return
    setLoading(true)
    try {
      const res = await fetch(`/api/kumbung/${kumbungId}/history?period=${p}`)
      if (res.ok) {
        const data: { points: HistoryPoint[] } = await res.json()
        setPoints(data.points)
      }
    } catch {
      /* keep previous data */
    } finally {
      setLoading(false)
    }
  }

  function toggleLine(key: string) {
    setActiveLines((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const chartData = points.map((p) => ({
    time:
      period === '24h'
        ? new Date(p.bucket).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : new Date(p.bucket).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit' }),
    temperature: p.temperature,
    humidity: p.humidity,
    co2Ppm: p.co2Ppm,
  }))

  return (
    <Card>
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">{t('history')}</CardTitle>
        <div className="flex items-center gap-2">
          {/* Period switcher */}
          <div className="inline-flex rounded-lg border border-neutral-200 p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => loadPeriod(p)}
                className={cn(
                  'px-2.5 py-1 text-xs font-medium rounded-md transition-colors',
                  period === p
                    ? 'bg-brand-500 text-white'
                    : 'text-neutral-500 hover:text-neutral-700'
                )}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Line toggles */}
        <div className="flex flex-wrap gap-2 mb-3">
          {CHART_SENSORS.map((s) => (
            <button
              key={s.key}
              onClick={() => toggleLine(s.key)}
              className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-full border transition-colors"
              style={{
                borderColor: activeLines.has(s.key) ? s.color : '#e5e7eb',
                color: activeLines.has(s.key) ? s.color : '#9ca3af',
                backgroundColor: activeLines.has(s.key) ? `${s.color}15` : 'transparent',
              }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </button>
          ))}
        </div>

        <div className="relative">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-sm rounded-lg">
              <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
            </div>
          )}

          {chartData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm text-neutral-400">
              No sensor history available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  interval="preserveStartEnd"
                  minTickGap={30}
                />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }} />
                {CHART_SENSORS.map((s) =>
                  activeLines.has(s.key) ? (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      stroke={s.color}
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                      connectNulls
                    />
                  ) : null
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
