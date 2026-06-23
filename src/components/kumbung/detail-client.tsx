'use client'

import { useTranslations } from 'next-intl'
import { formatRelativeTime } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { SensorCards } from './sensor-card'
import { ActuatorControls } from './actuator-controls'
import { SensorHistoryChart } from './sensor-history-chart'
import { BatchTimeline } from './batch-timeline'
import { CameraFeed } from './camera-feed'
import { useSensorStream } from '@/hooks/use-sensor-stream'
import type {
  Kumbung,
  ActuatorStatus,
  Batch,
  SensorData,
  SubscriptionTier,
  CameraSnapshot,
} from '@/db/schema'
import type { ActuatorStatusPayload } from '@/lib/iot-contract'

type Props = {
  kumbung: Kumbung
  initialActuator: ActuatorStatus | null
  activeBatch: Batch | null
  sensorHistory: SensorData[]
  tier: SubscriptionTier
  latestSnapshot: CameraSnapshot | null
}

export function KumbungDetailClient({
  kumbung: k,
  initialActuator,
  activeBatch,
  sensorHistory,
  tier,
  latestSnapshot,
}: Props) {
  const t = useTranslations('kumbung')
  const tCommon = useTranslations('common')

  const { sensor, actuator, connected, lastUpdate } = useSensorStream(k.id)

  const actuatorDisplay: ActuatorStatusPayload | null =
    actuator ??
    (initialActuator
      ? {
          deviceId: k.deviceId ?? k.id,
          fogger: initialActuator.fogger,
          fan: initialActuator.fan,
          exhaust: initialActuator.exhaust,
          light: initialActuator.light,
        }
      : null)

  const stage = activeBatch?.currentStage === 'incubation' ? 'incubation' : 'fruiting'
  const isLive = connected || k.isOnline

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-neutral-900">{k.name}</h1>
            <Badge variant={isLive ? 'online' : 'offline'}>
              <span
                className={`w-1.5 h-1.5 rounded-full mr-1 ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`}
              />
              {isLive ? tCommon('online') : tCommon('offline')}
            </Badge>
          </div>
          {k.location && <p className="text-sm text-neutral-500">{k.location}</p>}
          {lastUpdate && (
            <p className="text-xs text-neutral-400 mt-0.5">
              Updated {formatRelativeTime(lastUpdate.toISOString())}
            </p>
          )}
        </div>
      </div>

      {/* Live sensors */}
      <div>
        <h2 className="text-sm font-semibold text-neutral-600 uppercase tracking-wide mb-3">
          {t('sensors')}
        </h2>
        <SensorCards reading={sensor} stage={stage} />
      </div>

      {/* Actuator controls */}
      <ActuatorControls kumbungId={k.id} actuator={actuatorDisplay} />

      {/* Batch timeline */}
      <BatchTimeline batch={activeBatch} />

      {/* History chart + camera in a responsive grid */}
      <div className="grid lg:grid-cols-2 gap-5">
        <SensorHistoryChart kumbungId={k.id} initialHistory={sensorHistory} />
        <CameraFeed tier={tier} latestSnapshot={latestSnapshot} />
      </div>
    </div>
  )
}
