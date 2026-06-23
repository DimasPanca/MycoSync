import type { Kumbung } from '@/db/schema'

// Client-safe types and style maps for kumbung status.
// No server-only imports here so client components can use them.

export type KumbungOverallStatus = 'optimal' | 'warning' | 'critical' | 'offline' | 'no_data'

export type LatestReading = {
  temperature: number | null
  humidity: number | null
  co2Ppm: number | null
  moisture: number | null
  recordedAt: Date
}

export type KumbungWithStatus = Kumbung & {
  latestReading: LatestReading | null
  status: KumbungOverallStatus
  stage: 'incubation' | 'fruiting'
}

/** Tailwind classes for the status dot/badge per overall status. */
export const STATUS_STYLES: Record<
  KumbungOverallStatus,
  { dot: string; badge: string; label: string }
> = {
  optimal: { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700', label: 'Optimal' },
  warning: { dot: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700', label: 'Warning' },
  critical: { dot: 'bg-red-500', badge: 'bg-red-100 text-red-700', label: 'Critical' },
  offline: { dot: 'bg-neutral-400', badge: 'bg-neutral-100 text-neutral-500', label: 'Offline' },
  no_data: { dot: 'bg-neutral-300', badge: 'bg-neutral-100 text-neutral-400', label: 'No data' },
}
