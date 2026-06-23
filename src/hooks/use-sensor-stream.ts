'use client'

import * as React from 'react'
import type { SensorSSEEvent, SensorPayload, ActuatorStatusPayload } from '@/lib/iot-contract'

type StreamState = {
  sensor: SensorPayload | null
  actuator: ActuatorStatusPayload | null
  latestAlert: { alertId: string; severity: string; title: string } | null
  connected: boolean
  lastUpdate: Date | null
  error: string | null
}

const INITIAL_STATE: StreamState = {
  sensor: null,
  actuator: null,
  latestAlert: null,
  connected: false,
  lastUpdate: null,
  error: null,
}

/**
 * React hook that subscribes to the SSE stream for a kumbung.
 * Auto-reconnects on disconnect (EventSource native behavior).
 *
 * Usage:
 *   const { sensor, actuator, connected } = useSensorStream(kumbungId)
 */
export function useSensorStream(kumbungId: string | null): StreamState {
  const [state, setState] = React.useState<StreamState>(INITIAL_STATE)

  React.useEffect(() => {
    if (!kumbungId) return

    let es: EventSource | null = null
    let reconnectTimer: ReturnType<typeof setTimeout>

    function connect() {
      es = new EventSource(`/api/iot/stream/${kumbungId}`)

      es.onopen = () => {
        setState((s) => ({ ...s, connected: true, error: null }))
      }

      es.onmessage = (event) => {
        try {
          const msg: SensorSSEEvent = JSON.parse(event.data)

          setState((s) => {
            const next = { ...s, lastUpdate: new Date() }

            if (msg.type === 'sensor' && msg.data) {
              next.sensor = msg.data as SensorPayload
            } else if (msg.type === 'actuator' && msg.data) {
              next.actuator = msg.data as ActuatorStatusPayload
            } else if (msg.type === 'alert' && msg.data) {
              next.latestAlert = msg.data as StreamState['latestAlert']
            }
            // heartbeat — just update lastUpdate

            return next
          })
        } catch {
          // Ignore malformed events
        }
      }

      es.onerror = () => {
        setState((s) => ({ ...s, connected: false }))
        es?.close()
        // Reconnect after 5s (EventSource reconnects automatically, but we add
        // a manual fallback in case the 55s server close confuses some browsers)
        reconnectTimer = setTimeout(connect, 5000)
      }
    }

    connect()

    return () => {
      clearTimeout(reconnectTimer)
      es?.close()
      setState(INITIAL_STATE)
    }
  }, [kumbungId])

  return state
}
