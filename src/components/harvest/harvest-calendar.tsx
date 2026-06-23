'use client'

import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type Props = {
  predictedDates: Date[]
  actualDates: Date[]
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function dateKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function HarvestCalendar({ predictedDates, actualDates }: Props) {
  const [viewDate, setViewDate] = React.useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const predictedSet = React.useMemo(
    () => new Set(predictedDates.map(dateKey)),
    [predictedDates]
  )
  const actualSet = React.useMemo(() => new Set(actualDates.map(dateKey)), [actualDates])

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayKey = dateKey(new Date())

  const cells: (Date | null)[] = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d))

  const monthLabel = viewDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })

  return (
    <Card>
      <CardHeader className="pb-3 flex-row items-center justify-between">
        <CardTitle className="text-base">{monthLabel}</CardTitle>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((d, i) => (
            <div key={i} className="text-center text-[10px] font-medium text-neutral-400 py-1">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell, i) => {
            if (!cell) return <div key={i} />
            const key = dateKey(cell)
            const isPredicted = predictedSet.has(key)
            const isActual = actualSet.has(key)
            const isToday = key === todayKey
            return (
              <div
                key={i}
                className={cn(
                  'relative aspect-square flex items-center justify-center text-xs rounded-lg',
                  isToday && 'font-bold text-brand-700',
                  isPredicted && 'ring-2 ring-brand-400 ring-inset text-brand-700',
                  !isPredicted && !isToday && 'text-neutral-600'
                )}
              >
                {cell.getDate()}
                {isActual && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-emerald-500" />
                )}
              </div>
            )
          })}
        </div>
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-neutral-100 text-xs text-neutral-500">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded ring-2 ring-brand-400 ring-inset" /> Predicted
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Harvested
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
