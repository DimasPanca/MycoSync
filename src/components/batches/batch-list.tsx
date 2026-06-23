'use client'

import * as React from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { Search, Package, ChevronRight, Plus } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { cn, formatDate } from '@/lib/utils'
import type { Batch, BatchStage } from '@/db/schema'

export type BatchWithKumbung = Batch & { kumbungName: string | null }

const STAGE_BADGE: Record<BatchStage, 'default' | 'info' | 'success' | 'warning' | 'destructive' | 'secondary'> = {
  preparation: 'secondary',
  sterilization: 'warning',
  inoculation: 'warning',
  incubation: 'info',
  fruiting: 'default',
  completed: 'success',
  failed: 'destructive',
}

export function BatchList({ batches }: { batches: BatchWithKumbung[] }) {
  const t = useTranslations('batches')
  const params = useParams()
  const locale = params.locale as string
  const [query, setQuery] = React.useState('')

  const filtered = batches.filter((b) => {
    if (!query) return true
    const q = query.toLowerCase()
    return (
      b.batchCode.toLowerCase().includes(q) ||
      b.spawnBatchCode?.toLowerCase().includes(q) ||
      b.spawnType?.toLowerCase().includes(q) ||
      b.kumbungName?.toLowerCase().includes(q)
    )
  })

  if (batches.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title={t('noBatches')}
        description={t('startFirst')}
        action={
          <Button asChild>
            <Link href={`/${locale}/batches/new`}>
              <Plus className="h-4 w-4" />
              {t('add')}
            </Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      {/* Spawn-code / batch search */}
      <Input
        placeholder={`${t('batchCode')} / ${t('spawnBatchCode')}...`}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        leftIcon={<Search className="h-4 w-4" />}
        className="max-w-sm"
      />

      <div className="grid sm:grid-cols-2 gap-3">
        {filtered.map((b, i) => (
          <motion.div
            key={b.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.3 }}
          >
            <Link href={`/${locale}/batches/${b.id}`}>
              <Card hover className="cursor-pointer group">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-neutral-900 group-hover:text-brand-700 transition-colors truncate">
                        {b.batchCode}
                      </p>
                      {b.kumbungName && (
                        <p className="text-xs text-neutral-500 mt-0.5 truncate">{b.kumbungName}</p>
                      )}
                    </div>
                    <Badge variant={STAGE_BADGE[b.currentStage]}>{t(`stages.${b.currentStage}`)}</Badge>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-neutral-500 mt-3">
                    {b.spawnBatchCode && (
                      <span className="truncate">
                        {t('spawnBatchCode')}: <span className="font-medium text-neutral-700">{b.spawnBatchCode}</span>
                      </span>
                    )}
                    {b.baglogCount != null && (
                      <span className="flex-shrink-0">{b.baglogCount} baglog</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-neutral-100 text-xs text-neutral-400">
                    <span>{formatDate(b.startedAt.toISOString())}</span>
                    <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-sm text-neutral-400 py-8">No batches match “{query}”.</p>
      )}
    </div>
  )
}
