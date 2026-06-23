'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { Thermometer, Droplets, Wind, Sprout, Plus } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { STATUS_STYLES, type KumbungWithStatus } from '@/lib/kumbung-status.shared'

export function DashboardKumbungGrid({ kumbung }: { kumbung: KumbungWithStatus[] }) {
  const t = useTranslations('kumbung')
  const tDash = useTranslations('dashboard')
  const params = useParams()
  const locale = params.locale as string

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">{t('title')}</CardTitle>
        <Button size="sm" asChild variant="outline">
          <Link href={`/${locale}/kumbung`}>View all</Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {kumbung.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm text-neutral-500 mb-4">{t('noKumbung')}</p>
            <Button asChild size="sm">
              <Link href={`/${locale}/kumbung/new`}>
                <Plus className="h-4 w-4" />
                {tDash('addKumbung')}
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {kumbung.slice(0, 6).map((k, i) => {
              const style = STATUS_STYLES[k.status]
              const r = k.latestReading
              return (
                <motion.div
                  key={k.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link href={`/${locale}/kumbung/${k.id}`}>
                    <div
                      className={cn(
                        'p-3 rounded-xl border transition-all cursor-pointer hover:shadow-card-hover',
                        k.status === 'critical'
                          ? 'border-red-200 bg-red-50/40'
                          : k.status === 'warning'
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-neutral-200 hover:border-brand-200'
                      )}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-neutral-900 truncate">
                          {k.name}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                            style.badge
                          )}
                        >
                          <span className={cn('w-1.5 h-1.5 rounded-full', style.dot)} />
                          {style.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-center">
                        <Metric
                          icon={Thermometer}
                          color="text-orange-500"
                          bg="bg-orange-50"
                          value={r?.temperature}
                          unit="°"
                        />
                        <Metric
                          icon={Droplets}
                          color="text-blue-500"
                          bg="bg-blue-50"
                          value={r?.humidity}
                          unit="%"
                        />
                        <Metric
                          icon={Wind}
                          color="text-purple-500"
                          bg="bg-purple-50"
                          value={r?.co2Ppm}
                          unit=""
                        />
                        <Metric
                          icon={Sprout}
                          color="text-brand-600"
                          bg="bg-brand-50"
                          value={r?.moisture}
                          unit="%"
                        />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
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
    <div className={cn('rounded-lg p-1.5', bg)}>
      <Icon className={cn('h-3.5 w-3.5 mx-auto mb-0.5', color)} />
      <p className="text-[11px] font-medium text-neutral-700 leading-none">{display}</p>
    </div>
  )
}
