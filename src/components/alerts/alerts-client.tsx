'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion, AnimatePresence } from 'framer-motion'
import {
  AlertTriangle,
  Info,
  CheckCircle2,
  Wind,
  Fan,
  Droplets,
  Loader2,
  Check,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn, formatRelativeTime } from '@/lib/utils'
import { useToast } from '@/stores/toast'
import { resolveAlertAction } from '@/app/actions/alerts'
import { issueCommandAction } from '@/app/actions/commands'
import type { Alert, AlertType, AlertSeverity } from '@/db/schema'
import type { ActuatorName } from '@/lib/commands'

export type AlertWithKumbung = Alert & { kumbungName: string | null }

type SuggestedCommand = {
  labelKey: 'exhaustOn' | 'fanOn' | 'foggerOn' | 'exhaustOff'
  actuator: ActuatorName
  state: boolean
  icon: React.ComponentType<{ className?: string }>
}

// Map each alert type to recommended one-tap actuator actions
const SUGGESTED_COMMANDS: Partial<Record<AlertType, SuggestedCommand[]>> = {
  temperature_high: [
    { labelKey: 'exhaustOn', actuator: 'exhaust', state: true, icon: Wind },
    { labelKey: 'fanOn', actuator: 'fan', state: true, icon: Fan },
  ],
  temperature_low: [{ labelKey: 'exhaustOff', actuator: 'exhaust', state: false, icon: Wind }],
  humidity_high: [{ labelKey: 'exhaustOn', actuator: 'exhaust', state: true, icon: Wind }],
  humidity_low: [{ labelKey: 'foggerOn', actuator: 'fogger', state: true, icon: Droplets }],
  co2_high: [
    { labelKey: 'exhaustOn', actuator: 'exhaust', state: true, icon: Wind },
    { labelKey: 'fanOn', actuator: 'fan', state: true, icon: Fan },
  ],
}

const COMMAND_LABELS: Record<SuggestedCommand['labelKey'], string> = {
  exhaustOn: 'Turn on exhaust',
  fanOn: 'Turn on fan',
  foggerOn: 'Turn on fogger',
  exhaustOff: 'Turn off exhaust',
}

function SeverityIcon({ severity }: { severity: AlertSeverity }) {
  if (severity === 'critical') return <AlertTriangle className="h-5 w-5 text-red-500" />
  if (severity === 'warning') return <AlertTriangle className="h-5 w-5 text-amber-500" />
  return <Info className="h-5 w-5 text-blue-500" />
}

export function AlertsClient({ alerts }: { alerts: AlertWithKumbung[] }) {
  const t = useTranslations('alerts')
  const { toast } = useToast()
  const [tab, setTab] = React.useState<'open' | 'resolved'>('open')
  const [pendingId, setPendingId] = React.useState<string | null>(null)
  const [, startTransition] = React.useTransition()
  // Track locally-resolved alerts for instant UI feedback
  const [resolvedIds, setResolvedIds] = React.useState<Set<string>>(new Set())

  const openAlerts = alerts.filter((a) => !a.isResolved && !resolvedIds.has(a.id))
  const resolvedAlerts = alerts.filter((a) => a.isResolved || resolvedIds.has(a.id))
  const list = tab === 'open' ? openAlerts : resolvedAlerts

  function handleResolve(alertId: string) {
    setPendingId(alertId)
    startTransition(async () => {
      const result = await resolveAlertAction(alertId)
      setPendingId(null)
      if (result.success) {
        setResolvedIds((prev) => new Set(prev).add(alertId))
        toast({ title: 'Alert resolved', variant: 'success' })
      } else {
        toast({ title: 'Failed to resolve', description: result.error, variant: 'destructive' })
      }
    })
  }

  function handleCommand(
    kumbungId: string,
    actuator: ActuatorName,
    state: boolean,
    label: string
  ) {
    const key = `${kumbungId}-${actuator}`
    setPendingId(key)
    startTransition(async () => {
      const result = await issueCommandAction(kumbungId, actuator, state)
      setPendingId(null)
      if (result.success) {
        toast({ title: 'Command sent', description: label, variant: 'success' })
      } else {
        toast({ title: 'Command failed', description: result.error, variant: 'destructive' })
      }
    })
  }

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-lg border border-neutral-200 p-0.5">
        <button
          onClick={() => setTab('open')}
          className={cn(
            'px-4 py-1.5 text-sm font-medium rounded-md transition-colors',
            tab === 'open' ? 'bg-brand-500 text-white' : 'text-neutral-500 hover:text-neutral-700'
          )}
        >
          {t('openAlerts')} {openAlerts.length > 0 && `(${openAlerts.length})`}
        </button>
        <button
          onClick={() => setTab('resolved')}
          className={cn(
            'px-4 py-1.5 text-sm font-medium rounded-md transition-colors',
            tab === 'resolved' ? 'bg-brand-500 text-white' : 'text-neutral-500 hover:text-neutral-700'
          )}
        >
          {t('resolvedAlerts')}
        </button>
      </div>

      {/* List */}
      {list.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400 mb-3" />
          <p className="text-sm text-neutral-500">{t('noAlerts')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {list.map((alert) => {
              const suggestions =
                tab === 'open' && alert.kumbungId
                  ? SUGGESTED_COMMANDS[alert.type] ?? []
                  : []
              const isResolving = pendingId === alert.id

              return (
                <motion.div
                  key={alert.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <Card
                    className={cn(
                      'border-l-4',
                      alert.severity === 'critical'
                        ? 'border-l-red-500'
                        : alert.severity === 'warning'
                          ? 'border-l-amber-500'
                          : 'border-l-blue-500'
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <SeverityIcon severity={alert.severity} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-neutral-900">{alert.title}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                {alert.kumbungName && (
                                  <Badge variant="secondary">{alert.kumbungName}</Badge>
                                )}
                                <span className="text-xs text-neutral-400">
                                  {formatRelativeTime(alert.createdAt.toISOString())}
                                </span>
                              </div>
                            </div>
                            <Badge
                              variant={
                                alert.severity === 'critical'
                                  ? 'destructive'
                                  : alert.severity === 'warning'
                                    ? 'warning'
                                    : 'info'
                              }
                            >
                              {t(`severity.${alert.severity}`)}
                            </Badge>
                          </div>

                          {alert.description && (
                            <p className="text-sm text-neutral-600 mt-2">{alert.description}</p>
                          )}

                          {alert.sensorValue !== null && alert.thresholdValue !== null && (
                            <p className="text-xs text-neutral-500 mt-1">
                              Reading: <span className="font-medium">{alert.sensorValue}</span> ·
                              Threshold: <span className="font-medium">{alert.thresholdValue}</span>
                            </p>
                          )}

                          {alert.recommendedAction && (
                            <div className="mt-3 rounded-lg bg-brand-50 border border-brand-100 p-3">
                              <p className="text-xs font-semibold text-brand-700 mb-1">
                                Recommended action
                              </p>
                              <p className="text-sm text-brand-900">{alert.recommendedAction}</p>
                            </div>
                          )}

                          {/* Action buttons */}
                          {tab === 'open' && (
                            <div className="flex flex-wrap items-center gap-2 mt-3">
                              {suggestions.map((cmd) => {
                                const key = `${alert.kumbungId}-${cmd.actuator}`
                                const cmdPending = pendingId === key
                                const CmdIcon = cmd.icon
                                return (
                                  <Button
                                    key={cmd.labelKey}
                                    size="sm"
                                    variant="outline"
                                    disabled={!!pendingId}
                                    onClick={() =>
                                      handleCommand(
                                        alert.kumbungId!,
                                        cmd.actuator,
                                        cmd.state,
                                        COMMAND_LABELS[cmd.labelKey]
                                      )
                                    }
                                  >
                                    {cmdPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <CmdIcon className="h-4 w-4" />
                                    )}
                                    {COMMAND_LABELS[cmd.labelKey]}
                                  </Button>
                                )
                              })}
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={!!pendingId}
                                onClick={() => handleResolve(alert.id)}
                              >
                                {isResolving ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )}
                                {t('resolve')}
                              </Button>
                            </div>
                          )}

                          {tab === 'resolved' && alert.resolvedAt && (
                            <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                              <Check className="h-3 w-3" />
                              {t('resolvedAt')} {formatRelativeTime(alert.resolvedAt.toISOString())}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
