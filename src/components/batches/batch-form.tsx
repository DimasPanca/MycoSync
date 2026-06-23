'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createBatchAction } from '@/app/actions/batches'

type KumbungOption = { id: string; name: string }

export function BatchForm({ kumbungOptions }: { kumbungOptions: KumbungOption[] }) {
  const t = useTranslations('batches')
  const tCommon = useTranslations('common')
  const tKumbung = useTranslations('kumbung')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)
  const [kumbungId, setKumbungId] = React.useState<string>(kumbungOptions[0]?.id ?? '')

  const today = new Date().toISOString().slice(0, 10)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!kumbungId) {
      setError('Please select a kumbung')
      return
    }

    setPending(true)
    const fd = new FormData(e.currentTarget)
    const result = await createBatchAction({
      kumbungId,
      batchCode: fd.get('batchCode')?.toString() ?? '',
      spawnType: fd.get('spawnType')?.toString(),
      spawnBatchCode: fd.get('spawnBatchCode')?.toString(),
      baglogCount: fd.get('baglogCount') ? Number(fd.get('baglogCount')) : undefined,
      startedAt: fd.get('startedAt')?.toString(),
      notes: fd.get('notes')?.toString(),
    })
    if (result && !result.success) {
      setError(result.error)
      setPending(false)
    }
    // success → action redirects
  }

  if (kumbungOptions.length === 0) {
    return (
      <Alert variant="warning">
        <AlertDescription>
          You need to add a kumbung before creating a batch.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card>
          <CardContent className="p-5 space-y-4">
            {/* Kumbung select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">{tKumbung('title')}</label>
              <Select value={kumbungId} onValueChange={setKumbungId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select kumbung" />
                </SelectTrigger>
                <SelectContent>
                  {kumbungOptions.map((k) => (
                    <SelectItem key={k.id} value={k.id}>
                      {k.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Input name="batchCode" label={t('batchCode')} placeholder="BATCH-2026-001" required />

            <div className="grid sm:grid-cols-2 gap-4">
              <Input name="spawnType" label={t('spawnType')} placeholder="F2 grain spawn" />
              <Input name="spawnBatchCode" label={t('spawnBatchCode')} placeholder="SPAWN-A-12" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input name="baglogCount" type="number" min={0} label={t('baglogCount')} placeholder="500" />
              <Input name="startedAt" type="date" label={t('startedAt')} defaultValue={today} />
            </div>

            <Textarea name="notes" label={tCommon('description')} placeholder="Optional notes about this batch..." />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" loading={pending}>
            {pending ? tCommon('loading') : tCommon('save')}
          </Button>
          <Button type="button" variant="outline" onClick={() => history.back()}>
            {tCommon('cancel')}
          </Button>
        </div>
      </form>
    </motion.div>
  )
}
