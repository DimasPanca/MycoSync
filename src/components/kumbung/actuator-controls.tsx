'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Wind, Droplets, Fan, Lightbulb, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useToast } from '@/stores/toast'
import type { ActuatorStatusPayload } from '@/lib/iot-contract'

type ActuatorControlsProps = {
  kumbungId: string
  actuator: ActuatorStatusPayload | null
  onUpdate?: (actuator: ActuatorStatusPayload) => void
}

type ActuatorKey = 'fogger' | 'fan' | 'exhaust' | 'light'

const ACTUATOR_META: Record<ActuatorKey, {
  icon: React.ComponentType<{ className?: string }>
  labelKey: string
  activeColor: string
  activeBg: string
}> = {
  fogger: { icon: Droplets, labelKey: 'fogger', activeColor: 'text-blue-600', activeBg: 'bg-blue-100' },
  fan: { icon: Fan, labelKey: 'fan', activeColor: 'text-brand-600', activeBg: 'bg-brand-100' },
  exhaust: { icon: Wind, labelKey: 'exhaust', activeColor: 'text-purple-600', activeBg: 'bg-purple-100' },
  light: { icon: Lightbulb, labelKey: 'light', activeColor: 'text-amber-600', activeBg: 'bg-amber-100' },
}

export function ActuatorControls({ kumbungId, actuator, onUpdate }: ActuatorControlsProps) {
  const t = useTranslations('kumbung')
  const { toast } = useToast()
  const [pending, setPending] = React.useState<ActuatorKey | null>(null)
  const [localState, setLocalState] = React.useState<ActuatorStatusPayload | null>(actuator)

  React.useEffect(() => {
    setLocalState(actuator)
  }, [actuator])

  async function toggle(key: ActuatorKey) {
    if (pending) return
    const currentState = localState?.[key] ?? false
    const newState = !currentState

    setPending(key)

    // Optimistically update UI
    setLocalState((prev) =>
      prev ? { ...prev, [key]: newState } : { deviceId: kumbungId, fogger: false, fan: false, exhaust: false, light: false, [key]: newState }
    )

    try {
      const res = await fetch(`/api/iot/command/${kumbungId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actuator: key, state: newState }),
      })

      if (!res.ok) {
        // Revert optimistic update
        setLocalState((prev) => prev ? { ...prev, [key]: currentState } : null)
        const data = await res.json().catch(() => ({}))
        toast({
          title: t(meta(key).labelKey as keyof typeof t),
          description: data.error ?? 'Command failed',
          variant: 'destructive',
        })
      } else {
        if (onUpdate && localState) onUpdate({ ...localState, [key]: newState })
        toast({
          title: `${t(meta(key).labelKey as keyof typeof t)} ${newState ? t('turnOn') : t('turnOff')}`,
          description: 'Command sent to device',
          variant: 'success',
        })
      }
    } catch {
      setLocalState((prev) => prev ? { ...prev, [key]: currentState } : null)
      toast({ title: 'Network error', description: 'Could not reach the server', variant: 'destructive' })
    } finally {
      setPending(null)
    }
  }

  function meta(key: ActuatorKey) {
    return ACTUATOR_META[key]
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t('actuators')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(ACTUATOR_META) as ActuatorKey[]).map((key) => {
            const meta = ACTUATOR_META[key]
            const isOn = localState?.[key] ?? false
            const isLoading = pending === key
            const Icon = meta.icon

            return (
              <button
                key={key}
                onClick={() => toggle(key)}
                disabled={!!pending}
                className={cn(
                  'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer',
                  'disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                  isOn
                    ? `border-transparent ${meta.activeBg} ${meta.activeColor}`
                    : 'border-neutral-200 text-neutral-400 hover:border-neutral-300 hover:text-neutral-600'
                )}
              >
                {isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Icon className="h-6 w-6" />
                )}
                <span className="text-xs font-medium">{t(meta.labelKey as keyof typeof t)}</span>
                <span className={cn('text-[10px] font-semibold uppercase tracking-wide', isOn ? 'opacity-80' : 'opacity-40')}>
                  {isOn ? t('turnOff') : t('turnOn')}
                </span>
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
