'use client'

import { useTranslations } from 'next-intl'
import { Check, Circle, Sprout } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn, formatDate } from '@/lib/utils'
import type { Batch, BatchStage } from '@/db/schema'

// Ordered production stages (terminal states handled separately)
const STAGE_ORDER: BatchStage[] = [
  'preparation',
  'sterilization',
  'inoculation',
  'incubation',
  'fruiting',
]

export function BatchTimeline({ batch }: { batch: Batch | null }) {
  const t = useTranslations('batches')

  if (!batch) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center py-8 text-center">
            <Sprout className="h-8 w-8 text-neutral-300 mb-2" />
            <p className="text-sm text-neutral-500">{t('noBatches')}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const isFailed = batch.currentStage === 'failed'
  const isCompleted = batch.currentStage === 'completed'
  const currentIndex = isCompleted
    ? STAGE_ORDER.length
    : STAGE_ORDER.indexOf(batch.currentStage)

  return (
    <Card>
      <CardHeader className="pb-3 flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">{batch.batchCode}</CardTitle>
          <p className="text-xs text-neutral-500 mt-0.5">
            Started {formatDate(batch.startedAt.toISOString())}
          </p>
        </div>
        {isFailed ? (
          <Badge variant="destructive">{t('stages.failed')}</Badge>
        ) : isCompleted ? (
          <Badge variant="success">{t('stages.completed')}</Badge>
        ) : (
          <Badge variant="info">{t(`stages.${batch.currentStage}`)}</Badge>
        )}
      </CardHeader>
      <CardContent>
        {/* Horizontal stepper (desktop) / vertical (mobile) */}
        <ol className="flex flex-col sm:flex-row sm:items-start gap-0 sm:gap-1">
          {STAGE_ORDER.map((stage, i) => {
            const done = i < currentIndex
            const active = i === currentIndex && !isCompleted && !isFailed
            const isLast = i === STAGE_ORDER.length - 1

            return (
              <li key={stage} className="flex sm:flex-col sm:items-center sm:flex-1 gap-3 sm:gap-2">
                {/* Connector + node row */}
                <div className="flex sm:flex-col items-center sm:w-full">
                  <div
                    className={cn(
                      'flex items-center justify-center w-8 h-8 rounded-full border-2 flex-shrink-0 z-10',
                      done && 'bg-brand-500 border-brand-500 text-white',
                      active && 'bg-white border-brand-500 text-brand-600',
                      !done && !active && 'bg-white border-neutral-200 text-neutral-300'
                    )}
                  >
                    {done ? (
                      <Check className="h-4 w-4" />
                    ) : active ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-500 animate-pulse" />
                    ) : (
                      <Circle className="h-3 w-3" />
                    )}
                  </div>
                  {/* Connector line */}
                  {!isLast && (
                    <div
                      className={cn(
                        'sm:h-0.5 sm:w-full sm:flex-1 w-0.5 h-6 ml-[15px] sm:ml-0 sm:mt-0',
                        done ? 'bg-brand-500' : 'bg-neutral-200'
                      )}
                    />
                  )}
                </div>

                {/* Label */}
                <div className="pb-4 sm:pb-0 sm:text-center sm:px-1">
                  <p
                    className={cn(
                      'text-xs font-medium',
                      active ? 'text-brand-700' : done ? 'text-neutral-700' : 'text-neutral-400'
                    )}
                  >
                    {t(`stages.${stage}`)}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>

        {batch.estimatedHarvestDate && !isCompleted && !isFailed && (
          <div className="mt-4 pt-4 border-t border-neutral-100 flex items-center justify-between">
            <span className="text-xs text-neutral-500">{t('estimatedHarvest')}</span>
            <span className="text-sm font-medium text-neutral-800">
              {formatDate(batch.estimatedHarvestDate.toISOString())}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
