'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Plus, Leaf, DollarSign, TrendingUp, Award, CalendarClock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { HarvestCalendar } from './harvest-calendar'
import { useToast } from '@/stores/toast'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { recordHarvestAction } from '@/app/actions/harvest'
import type { HarvestLog, HarvestQuality } from '@/db/schema'

export type HarvestLogRow = HarvestLog & {
  batchCode: string | null
  kumbungName: string | null
}

export type HarvestPredictionRow = {
  batchId: string
  batchCode: string
  kumbungName: string | null
  date: Date
  daysRemaining: number
  flushNumber: number
  confidence: number
}

type Summary = {
  totalWeightKg: number
  totalRevenue: number
  avgYieldKg: number
  gradeAPercent: number
  harvestCount: number
}

type BatchOption = { id: string; code: string; kumbungName: string | null }

const QUALITIES: HarvestQuality[] = ['grade_a', 'grade_b', 'grade_c', 'rejected']

export function HarvestClient({
  summary,
  predictions,
  logs,
  batchOptions,
}: {
  summary: Summary
  predictions: HarvestPredictionRow[]
  logs: HarvestLogRow[]
  batchOptions: BatchOption[]
}) {
  const t = useTranslations('harvest')
  const { toast } = useToast()
  const [open, setOpen] = React.useState(false)

  const actualDates = logs.map((l) => new Date(l.harvestedAt))
  const predictedDates = predictions.map((p) => new Date(p.date))

  const summaryCards = [
    { label: t('summary.totalWeight'), value: `${summary.totalWeightKg.toFixed(1)} kg`, icon: Leaf, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: t('summary.totalRevenue'), value: formatCurrency(summary.totalRevenue), icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: t('summary.avgYield'), value: `${summary.avgYieldKg.toFixed(1)} kg`, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: t('summary.bestGrade'), value: `${summary.gradeAPercent.toFixed(0)}%`, icon: Award, color: 'text-amber-600', bg: 'bg-amber-50' },
  ]

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <Button onClick={() => setOpen(true)} disabled={batchOptions.length === 0}>
          <Plus className="h-4 w-4" />
          {t('add')}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <CardContent className="p-4">
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center mb-3', c.bg)}>
                  <c.icon className={cn('h-4 w-4', c.color)} />
                </div>
                <p className="text-2xl font-bold text-neutral-900">{c.value}</p>
                <p className="text-xs text-neutral-500 mt-0.5">{c.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Rotation schedule (predictions) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-brand-500" />
              Harvest Rotation
            </CardTitle>
          </CardHeader>
          <CardContent>
            {predictions.length === 0 ? (
              <p className="text-sm text-neutral-400 py-6 text-center">No upcoming harvests predicted</p>
            ) : (
              <div className="space-y-2">
                {predictions.map((p) => (
                  <div
                    key={p.batchId}
                    className="flex items-center justify-between p-3 rounded-xl bg-neutral-50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">{p.batchCode}</p>
                      <p className="text-xs text-neutral-500">
                        Flush #{p.flushNumber}
                        {p.kumbungName ? ` · ${p.kumbungName}` : ''}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-medium text-neutral-800">{formatDate(p.date.toISOString())}</p>
                      <Badge variant={p.daysRemaining <= 0 ? 'destructive' : p.daysRemaining <= 3 ? 'warning' : 'secondary'}>
                        {p.daysRemaining <= 0 ? 'Due now' : `${p.daysRemaining}d`}
                      </Badge>
                    </div>
                  </div>
                ))}
                <p className="text-[10px] text-neutral-400 pt-1">
                  Rule-based estimate · ML prediction in V1.5
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Calendar */}
        <HarvestCalendar predictedDates={predictedDates} actualDates={actualDates} />
      </div>

      {/* Harvest log */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-neutral-400 py-6 text-center">No harvests recorded yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-neutral-500 border-b border-neutral-100">
                    <th className="py-2 pr-4 font-medium">{t('harvestedAt')}</th>
                    <th className="py-2 pr-4 font-medium">Batch</th>
                    <th className="py-2 pr-4 font-medium">#</th>
                    <th className="py-2 pr-4 font-medium">{t('weightKg')}</th>
                    <th className="py-2 pr-4 font-medium">{t('quality')}</th>
                    <th className="py-2 font-medium">{t('totalRevenue')}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => {
                    const revenue = l.pricePerKg ? Number(l.weightKg) * Number(l.pricePerKg) : 0
                    return (
                      <tr key={l.id} className="border-b border-neutral-50 last:border-0">
                        <td className="py-2 pr-4 text-neutral-600 whitespace-nowrap">{formatDate(l.harvestedAt.toISOString())}</td>
                        <td className="py-2 pr-4 text-neutral-700">{l.batchCode ?? '—'}</td>
                        <td className="py-2 pr-4 text-neutral-500">{l.harvestNumber}</td>
                        <td className="py-2 pr-4 font-medium text-neutral-800">{Number(l.weightKg).toFixed(1)} kg</td>
                        <td className="py-2 pr-4">
                          <Badge variant={l.quality === 'grade_a' ? 'success' : l.quality === 'rejected' ? 'destructive' : 'secondary'}>
                            {t(`grades.${l.quality}`)}
                          </Badge>
                        </td>
                        <td className="py-2 text-neutral-600">{revenue > 0 ? formatCurrency(revenue) : '—'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <RecordHarvestDialog
        open={open}
        onOpenChange={setOpen}
        batchOptions={batchOptions}
        onSuccess={() => toast({ title: 'Harvest recorded', variant: 'success' })}
        onError={(msg) => toast({ title: 'Error', description: msg, variant: 'destructive' })}
      />
    </div>
  )
}

function RecordHarvestDialog({
  open,
  onOpenChange,
  batchOptions,
  onSuccess,
  onError,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  batchOptions: BatchOption[]
  onSuccess: () => void
  onError: (msg: string) => void
}) {
  const t = useTranslations('harvest')
  const tCommon = useTranslations('common')
  const [batchId, setBatchId] = React.useState(batchOptions[0]?.id ?? '')
  const [quality, setQuality] = React.useState<HarvestQuality>('grade_a')
  const [pending, setPending] = React.useState(false)
  const today = new Date().toISOString().slice(0, 10)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!batchId) return onError('Please select a batch')
    setPending(true)
    const fd = new FormData(e.currentTarget)
    const result = await recordHarvestAction({
      batchId,
      weightKg: Number(fd.get('weightKg')),
      quality,
      pricePerKg: fd.get('pricePerKg') ? Number(fd.get('pricePerKg')) : undefined,
      harvestedAt: fd.get('harvestedAt')?.toString(),
      notes: fd.get('notes')?.toString(),
    })
    setPending(false)
    if (result.success) {
      onOpenChange(false)
      onSuccess()
    } else {
      onError(result.error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('add')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="px-6 space-y-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-neutral-700">Batch</label>
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger>
                <SelectValue placeholder="Select batch" />
              </SelectTrigger>
              <SelectContent>
                {batchOptions.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.code}
                    {b.kumbungName ? ` · ${b.kumbungName}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input name="weightKg" type="number" step="0.1" min={0} label={t('weightKg')} placeholder="5.0" required />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">{t('quality')}</label>
              <Select value={quality} onValueChange={(v) => setQuality(v as HarvestQuality)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUALITIES.map((q) => (
                    <SelectItem key={q} value={q}>
                      {t(`grades.${q}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input name="pricePerKg" type="number" step="100" min={0} label={t('pricePerKg')} placeholder="15000" />
            <Input name="harvestedAt" type="date" label={t('harvestedAt')} defaultValue={today} />
          </div>

          <Textarea name="notes" label={tCommon('description')} placeholder="Optional..." />

          <DialogFooter className="px-0 pb-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" loading={pending}>
              {tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
