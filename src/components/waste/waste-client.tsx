'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Plus, Recycle, Trash2, Leaf, DollarSign } from 'lucide-react'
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
import { useToast } from '@/stores/toast'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { estimateRevenue } from '@/lib/waste-economics'
import { recordWasteAction } from '@/app/actions/waste'
import type { WasteRecord, WasteRoute } from '@/db/schema'

export type WasteRow = WasteRecord & {
  batchCode: string | null
  kumbungName: string | null
}

type Summary = {
  totalWeightKg: number
  divertedWeightKg: number
  circularScore: number
  estRevenue: number
}

type BatchOption = { id: string; code: string }

const ROUTES: WasteRoute[] = ['biomass', 'compost', 'animal_feed', 'landfill', 'other']

export function WasteClient({
  summary,
  records,
  batchOptions,
}: {
  summary: Summary
  records: WasteRow[]
  batchOptions: BatchOption[]
}) {
  const t = useTranslations('waste')
  const { toast } = useToast()
  const [open, setOpen] = React.useState(false)

  const summaryCards = [
    { label: 'Total Waste', value: `${summary.totalWeightKg.toFixed(1)} kg`, icon: Trash2, color: 'text-neutral-600', bg: 'bg-neutral-100' },
    { label: t('diverted'), value: `${summary.divertedWeightKg.toFixed(1)} kg`, icon: Leaf, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: t('circularScore'), value: `${summary.circularScore.toFixed(0)}%`, icon: Recycle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Est. Revenue', value: formatCurrency(summary.estRevenue), icon: DollarSign, color: 'text-amber-600', bg: 'bg-amber-50' },
  ]

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          {t('add')}
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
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

      {/* Records */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="text-sm text-neutral-400 py-6 text-center">No waste records yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-neutral-500 border-b border-neutral-100">
                    <th className="py-2 pr-4 font-medium">{t('disposedAt')}</th>
                    <th className="py-2 pr-4 font-medium">{t('wasteType')}</th>
                    <th className="py-2 pr-4 font-medium">{t('weightKg')}</th>
                    <th className="py-2 pr-4 font-medium">{t('route')}</th>
                    <th className="py-2 font-medium">Est. value</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id} className="border-b border-neutral-50 last:border-0">
                      <td className="py-2 pr-4 text-neutral-600 whitespace-nowrap">{formatDate(r.disposedAt.toISOString())}</td>
                      <td className="py-2 pr-4 text-neutral-700">{r.wasteType}</td>
                      <td className="py-2 pr-4 font-medium text-neutral-800">{Number(r.weightKg).toFixed(1)} kg</td>
                      <td className="py-2 pr-4">
                        <Badge variant={r.route === 'landfill' ? 'secondary' : 'success'}>
                          {t(`routes.${r.route}`)}
                        </Badge>
                      </td>
                      <td className="py-2 text-neutral-600">
                        {formatCurrency(estimateRevenue(r.route, Number(r.weightKg)))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <RecordWasteDialog
        open={open}
        onOpenChange={setOpen}
        batchOptions={batchOptions}
        onSuccess={() => toast({ title: 'Waste recorded', variant: 'success' })}
        onError={(msg) => toast({ title: 'Error', description: msg, variant: 'destructive' })}
      />
    </div>
  )
}

function RecordWasteDialog({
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
  const t = useTranslations('waste')
  const tCommon = useTranslations('common')
  const [batchId, setBatchId] = React.useState<string>('none')
  const [route, setRoute] = React.useState<WasteRoute>('biomass')
  const [pending, setPending] = React.useState(false)
  const today = new Date().toISOString().slice(0, 10)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    const fd = new FormData(e.currentTarget)
    const result = await recordWasteAction({
      batchId: batchId === 'none' ? undefined : batchId,
      wasteType: fd.get('wasteType')?.toString() ?? '',
      weightKg: Number(fd.get('weightKg')),
      route,
      disposalPartner: fd.get('disposalPartner')?.toString(),
      disposedAt: fd.get('disposedAt')?.toString(),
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
          <div className="grid grid-cols-2 gap-3">
            <Input name="wasteType" label={t('wasteType')} placeholder="Spent baglog" required defaultValue="Spent baglog" />
            <Input name="weightKg" type="number" step="0.1" min={0} label={t('weightKg')} placeholder="20.0" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">{t('route')}</label>
              <Select value={route} onValueChange={(v) => setRoute(v as WasteRoute)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROUTES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {t(`routes.${r}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">Batch (optional)</label>
              <Select value={batchId} onValueChange={setBatchId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {batchOptions.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input name="disposalPartner" label={t('partner')} placeholder="Local farm co-op" />
            <Input name="disposedAt" type="date" label={t('disposedAt')} defaultValue={today} />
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
