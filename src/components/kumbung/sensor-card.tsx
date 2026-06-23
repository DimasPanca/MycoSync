'use client'

import { useTranslations } from 'next-intl'
import { Thermometer, Droplets, Wind, Sprout } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getSensorStatus } from '@/lib/utils'
import { SENSOR_THRESHOLDS } from '@/db/schema'
import type { SensorPayload } from '@/lib/iot-contract'

type SensorCardProps = {
  reading: SensorPayload | null
  stage?: 'incubation' | 'fruiting'
}

export function SensorCards({ reading, stage = 'fruiting' }: SensorCardProps) {
  const t = useTranslations('kumbung')
  const thresholds = SENSOR_THRESHOLDS[stage]

  const sensors = [
    {
      key: 'temperature' as const,
      label: t('temperature'),
      icon: Thermometer,
      value: reading?.temperature,
      unit: t('unit.temperature'),
      range: thresholds.temperature,
      iconColor: 'text-orange-500',
      bg: 'bg-orange-50',
    },
    {
      key: 'humidity' as const,
      label: t('humidity'),
      icon: Droplets,
      value: reading?.humidity,
      unit: t('unit.humidity'),
      range: thresholds.humidity,
      iconColor: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      key: 'co2Ppm' as const,
      label: t('co2'),
      icon: Wind,
      value: reading?.co2Ppm,
      unit: t('unit.co2'),
      range: thresholds.co2Ppm,
      iconColor: 'text-purple-500',
      bg: 'bg-purple-50',
    },
    {
      key: 'moisture' as const,
      label: t('moisture'),
      icon: Sprout,
      value: reading?.moisture,
      unit: t('unit.moisture'),
      range: thresholds.moisture,
      iconColor: 'text-brand-600',
      bg: 'bg-brand-50',
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {sensors.map((s) => {
        const statusKey = s.value !== undefined ? getSensorStatus(s.value, s.range.min, s.range.max) : 'unknown'
        const statusVariant = statusKey === 'optimal' ? 'success' : statusKey === 'warning' ? 'warning' : statusKey === 'critical' ? 'destructive' : 'secondary'
        const statusLabel = t(`status.${statusKey}`)

        return (
          <Card key={s.key} className="overflow-hidden">
            <CardContent className="p-4">
              <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
                <s.icon className={`h-4 w-4 ${s.iconColor}`} />
              </div>
              <p className="text-xs text-neutral-500 mb-0.5">{s.label}</p>
              <p className="text-2xl font-bold text-neutral-900">
                {s.value !== undefined ? (
                  <>
                    {typeof s.value === 'number' && !Number.isInteger(s.value)
                      ? s.value.toFixed(1)
                      : s.value}
                    <span className="text-sm font-normal text-neutral-500 ml-0.5">{s.unit}</span>
                  </>
                ) : (
                  <span className="text-neutral-300">—</span>
                )}
              </p>
              <div className="mt-2">
                <Badge variant={statusVariant as 'success' | 'warning' | 'destructive' | 'secondary'}>
                  {statusLabel}
                </Badge>
              </div>
              <p className="text-[10px] text-neutral-400 mt-1">
                {s.range.min}–{s.range.max}{s.unit}
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
