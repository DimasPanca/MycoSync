'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { createKumbungAction, updateKumbungAction } from '@/app/actions/kumbung'
import type { Kumbung } from '@/db/schema'

type KumbungFormProps =
  | { mode: 'create' }
  | { mode: 'edit'; kumbung: Kumbung }

export function KumbungForm(props: KumbungFormProps) {
  const t = useTranslations('kumbung')
  const tCommon = useTranslations('common')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  const defaultValues = props.mode === 'edit' ? props.kumbung : null

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)

    const formData = new FormData(e.currentTarget)

    if (props.mode === 'create') {
      const result = await createKumbungAction(formData)
      if (result && !result.success) {
        setError(result.error)
        setPending(false)
      }
      // On success, createKumbungAction redirects
    } else {
      const result = await updateKumbungAction(props.kumbung.id, formData)
      if (!result.success) {
        setError(result.error)
        setPending(false)
      }
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card>
          <CardContent className="p-5 space-y-4">
            <Input
              name="name"
              label={tCommon('name')}
              placeholder="Kumbung A1"
              required
              defaultValue={defaultValues?.name}
            />

            <Input
              name="description"
              label={tCommon('description')}
              placeholder="Main fruiting room"
              defaultValue={defaultValues?.description ?? ''}
            />

            <Input
              name="location"
              label={t('location')}
              placeholder="Building 1, Room 2"
              defaultValue={defaultValues?.location ?? ''}
            />

            <Input
              name="deviceId"
              label={t('deviceId')}
              placeholder="kumbung-a1-rpi"
              hint="Unique identifier for the edge device. Must match deviceId in sensor payloads."
              defaultValue={defaultValues?.deviceId ?? ''}
            />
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
