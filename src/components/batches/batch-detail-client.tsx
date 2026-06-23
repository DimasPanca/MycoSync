'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  XCircle,
  Thermometer,
  Droplets,
  FlaskConical,
  Sprout,
  Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { BatchTimeline } from '@/components/kumbung/batch-timeline'
import { StageChecklist } from './stage-checklist'
import { useToast } from '@/stores/toast'
import { formatDate, formatDateTime } from '@/lib/utils'
import { isTerminalStage, stageHasChecklist, nextStage } from '@/lib/batch-stages'
import {
  advanceStageAction,
  markBatchFailedAction,
  logStageAction,
} from '@/app/actions/batches'
import type {
  Batch,
  BatchStageLog,
  Checklist,
  ChecklistItem,
  HarvestLog,
} from '@/db/schema'

type Props = {
  batch: Batch
  kumbungName: string | null
  stageLogs: BatchStageLog[]
  checklists: Checklist[]
  harvests: HarvestLog[]
}

export function BatchDetailClient({ batch, kumbungName, stageLogs, checklists, harvests }: Props) {
  const t = useTranslations('batches')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  const [pending, setPending] = React.useState(false)
  const [failOpen, setFailOpen] = React.useState(false)
  const [, startTransition] = React.useTransition()

  const isDone = isTerminalStage(batch.currentStage)
  const currentChecklist = checklists.find((c) => c.stage === batch.currentStage)
  const checklistComplete = currentChecklist
    ? (currentChecklist.items as ChecklistItem[]).every((i) => i.checked)
    : true
  const next = nextStage(batch.currentStage)
  const advanceLabel = next ? t(`stages.${next}`) : t('stages.completed')

  function handleAdvance() {
    setPending(true)
    startTransition(async () => {
      const result = await advanceStageAction(batch.id)
      setPending(false)
      if (result.success) {
        toast({ title: 'Stage advanced', variant: 'success' })
      } else {
        toast({ title: 'Cannot advance', description: result.error, variant: 'destructive' })
      }
    })
  }

  function handleFail() {
    setFailOpen(false)
    setPending(true)
    startTransition(async () => {
      const result = await markBatchFailedAction(batch.id)
      setPending(false)
      if (result.success) toast({ title: 'Batch marked as failed', variant: 'warning' })
      else toast({ title: 'Error', description: result.error, variant: 'destructive' })
    })
  }

  async function handleLog(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setPending(true)
    const result = await logStageAction({
      batchId: batch.id,
      temperature: fd.get('temperature') ? Number(fd.get('temperature')) : undefined,
      humidity: fd.get('humidity') ? Number(fd.get('humidity')) : undefined,
      notes: fd.get('notes')?.toString() || undefined,
    })
    setPending(false)
    if (result.success) {
      toast({ title: 'Stage parameters saved', variant: 'success' })
      ;(e.target as HTMLFormElement).reset()
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' })
    }
  }

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{batch.batchCode}</h1>
          <div className="flex items-center gap-2 mt-1 text-sm text-neutral-500">
            {kumbungName && <span>{kumbungName}</span>}
            <span>·</span>
            <span>
              {t('startedAt')}: {formatDate(batch.startedAt.toISOString())}
            </span>
          </div>
        </div>

        {!isDone && (
          <div className="flex items-center gap-2">
            <Button onClick={handleAdvance} disabled={pending || !checklistComplete}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {next ? `${t('advanceStage')}: ${advanceLabel}` : t('stages.completed')}
            </Button>
            <Button variant="outline" onClick={() => setFailOpen(true)} disabled={pending}>
              <XCircle className="h-4 w-4" />
              {t('markFailed')}
            </Button>
          </div>
        )}
      </div>

      {!checklistComplete && !isDone && (
        <p className="text-xs text-amber-600">
          Complete the {t(`stages.${batch.currentStage}`)} checklist before advancing.
        </p>
      )}

      {/* Timeline */}
      <BatchTimeline batch={batch} />

      {/* Spawn trace + meta */}
      <div className="grid sm:grid-cols-3 gap-3">
        <MetaCard label={t('spawnType')} value={batch.spawnType ?? '—'} icon={Sprout} />
        <MetaCard label={t('spawnBatchCode')} value={batch.spawnBatchCode ?? '—'} icon={FlaskConical} />
        <MetaCard
          label={t('baglogCount')}
          value={batch.baglogCount != null ? String(batch.baglogCount) : '—'}
          icon={FlaskConical}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Current-stage checklist */}
        {currentChecklist && !isDone && <StageChecklist checklist={currentChecklist} />}

        {/* Stage parameter logging */}
        {!isDone && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {t('stageLog')} — {t(`stages.${batch.currentStage}`)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLog} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    name="temperature"
                    type="number"
                    step="0.1"
                    label="Temp (°C)"
                    placeholder="26.0"
                    leftIcon={<Thermometer className="h-4 w-4" />}
                  />
                  <Input
                    name="humidity"
                    type="number"
                    step="0.1"
                    label="Humidity (%)"
                    placeholder="85.0"
                    leftIcon={<Droplets className="h-4 w-4" />}
                  />
                </div>
                <Textarea name="notes" label={tCommon('description')} placeholder="Observations..." />
                <Button type="submit" size="sm" loading={pending}>
                  {tCommon('save')}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Stage history (incl. sterilization history) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('stageLog')} History</CardTitle>
        </CardHeader>
        <CardContent>
          {stageLogs.length === 0 ? (
            <p className="text-sm text-neutral-400 py-4 text-center">{tCommon('noData')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-neutral-500 border-b border-neutral-100">
                    <th className="py-2 pr-4 font-medium">{t('currentStage')}</th>
                    <th className="py-2 pr-4 font-medium">Started</th>
                    <th className="py-2 pr-4 font-medium">Duration</th>
                    <th className="py-2 pr-4 font-medium">Temp</th>
                    <th className="py-2 pr-4 font-medium">Humidity</th>
                    <th className="py-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {stageLogs.map((log) => (
                    <tr key={log.id} className="border-b border-neutral-50 last:border-0">
                      <td className="py-2 pr-4">
                        <Badge variant="secondary">{t(`stages.${log.stage}`)}</Badge>
                      </td>
                      <td className="py-2 pr-4 text-neutral-600 whitespace-nowrap">
                        {formatDateTime(log.startedAt.toISOString())}
                      </td>
                      <td className="py-2 pr-4 text-neutral-600 whitespace-nowrap">
                        {log.durationHours != null ? `${log.durationHours}h` : log.completedAt ? '—' : 'ongoing'}
                      </td>
                      <td className="py-2 pr-4 text-neutral-600">{log.temperature ?? '—'}</td>
                      <td className="py-2 pr-4 text-neutral-600">{log.humidity ?? '—'}</td>
                      <td className="py-2 text-neutral-500 max-w-[200px] truncate">{log.notes ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Harvests for this batch */}
      {harvests.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Harvests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {harvests.map((h) => (
                <div key={h.id} className="flex items-center justify-between text-sm py-1.5">
                  <span className="text-neutral-600">
                    Flush #{h.harvestNumber} · {formatDate(h.harvestedAt.toISOString())}
                  </span>
                  <span className="font-medium text-neutral-800">{Number(h.weightKg).toFixed(1)} kg</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Fail confirmation dialog */}
      <Dialog open={failOpen} onOpenChange={setFailOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('markFailed')}</DialogTitle>
            <DialogDescription>
              This will mark batch {batch.batchCode} as failed and stop tracking. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFailOpen(false)}>
              {tCommon('cancel')}
            </Button>
            <Button variant="destructive" onClick={handleFail}>
              {t('markFailed')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MetaCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card>
        <CardContent className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
            <Icon className="h-4 w-4 text-brand-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-neutral-500">{label}</p>
            <p className="text-sm font-medium text-neutral-800 truncate">{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
