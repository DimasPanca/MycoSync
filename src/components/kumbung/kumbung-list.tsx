'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { Thermometer, Droplets, Wind, Sprout, ChevronRight, Plus, Building2 } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { cn, formatRelativeTime } from '@/lib/utils'
import { STATUS_STYLES, type KumbungWithStatus } from '@/lib/kumbung-status.shared'

export function KumbungList({ kumbungList }: { kumbungList: KumbungWithStatus[] }) {
  const t = useTranslations('kumbung')
  const params = useParams()
  const locale = params.locale as string

  if (kumbungList.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title={t('noKumbung')}
        description={t('addFirst')}
        action={
          <Button asChild>
            <Link href={`/${locale}/kumbung/new`}>
              <Plus className="h-4 w-4" />
              {t('add')}
            </Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {kumbungList.map((k, i) => {
        const style = STATUS_STYLES[k.status]
        const r = k.latestReading
        return (
          <motion.div
            key={k.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.3 }}
          >
            <Link href={`/${locale}/kumbung/${k.id}`}>
              <Card
                hover
                className={cn(
                  'cursor-pointer group',
                  k.status === 'critical' && 'border-red-200',
                  k.status === 'warning' && 'border-amber-200'
                )}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0 mr-2">
                      <h3 className="font-semibold text-neutral-900 truncate group-hover:text-brand-700 transition-colors">
                        {k.name}
                      </h3>
                      {k.location && (
                        <p className="text-xs text-neutral-500 mt-0.5 truncate">{k.location}</p>
                      )}
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium flex-shrink-0',
                        style.badge
                      )}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full',
                          style.dot,
                          (k.status === 'optimal' || k.status === 'critical') && 'animate-pulse'
                        )}
                      />
                      {style.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mb-4">
                    <Metric icon={Thermometer} color="text-orange-500" bg="bg-orange-50" value={r?.temperature} unit="°C" />
                    <Metric icon={Droplets} color="text-blue-500" bg="bg-blue-50" value={r?.humidity} unit="%" />
                    <Metric icon={Wind} color="text-purple-500" bg="bg-purple-50" value={r?.co2Ppm} unit="" />
                    <Metric icon={Sprout} color="text-brand-600" bg="bg-brand-50" value={r?.moisture} unit="%" />
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>
                      {k.lastSeenAt
                        ? `Last seen ${formatRelativeTime(k.lastSeenAt.toISOString())}`
                        : 'Never connected'}
                    </span>
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}

function Metric({
  icon: Icon,
  color,
  bg,
  value,
  unit,
}: {
  icon: React.ComponentType<{ className?: string }>
  color: string
  bg: string
  value: number | null | undefined
  unit: string
}) {
  const display =
    value === null || value === undefined
      ? '—'
      : Number.isInteger(value)
        ? `${value}${unit}`
        : `${value.toFixed(1)}${unit}`
  return (
    <div className={cn('rounded-lg p-2 text-center', bg)}>
      <Icon className={cn('h-4 w-4 mx-auto mb-1', color)} />
      <p className="text-[11px] font-medium text-neutral-700 leading-none">{display}</p>
    </div>
  )
}
