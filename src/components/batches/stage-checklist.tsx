'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { CheckCircle2, ClipboardCheck } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/stores/toast'
import { updateChecklistAction } from '@/app/actions/batches'
import type { Checklist, ChecklistItem } from '@/db/schema'

export function StageChecklist({ checklist }: { checklist: Checklist }) {
  const t = useTranslations('batches')
  const { toast } = useToast()
  const [items, setItems] = React.useState<ChecklistItem[]>(checklist.items as ChecklistItem[])
  const [, startTransition] = React.useTransition()

  const checkedCount = items.filter((i) => i.checked).length
  const allChecked = checkedCount === items.length && items.length > 0

  function toggle(itemId: string, checked: boolean) {
    const next = items.map((i) =>
      i.id === itemId
        ? { ...i, checked, checkedAt: checked ? new Date().toISOString() : undefined }
        : i
    )
    setItems(next)

    startTransition(async () => {
      const result = await updateChecklistAction(checklist.id, next)
      if (!result.success) {
        // revert
        setItems(items)
        toast({ title: 'Failed to save', description: result.error, variant: 'destructive' })
      } else if (next.every((i) => i.checked)) {
        toast({ title: 'Checklist complete', variant: 'success' })
      }
    })
  }

  return (
    <Card className={allChecked ? 'border-emerald-200' : undefined}>
      <CardHeader className="pb-3 flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-brand-500" />
          {t('checklist')} — {t(`stages.${checklist.stage}`)}
        </CardTitle>
        {allChecked ? (
          <Badge variant="success">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            {checkedCount}/{items.length}
          </Badge>
        ) : (
          <Badge variant="warning">
            {checkedCount}/{items.length}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex items-start gap-3 p-2 rounded-lg hover:bg-neutral-50 cursor-pointer transition-colors"
          >
            <Checkbox
              checked={item.checked}
              onCheckedChange={(c) => toggle(item.id, c === true)}
              className="mt-0.5"
            />
            <span
              className={
                item.checked ? 'text-sm text-neutral-400 line-through' : 'text-sm text-neutral-700'
              }
            >
              {item.label}
            </span>
          </label>
        ))}
      </CardContent>
    </Card>
  )
}
