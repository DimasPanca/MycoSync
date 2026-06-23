'use client'

import * as React from 'react'
import { useLocale } from 'next-intl'

export type ChatMsg = { role: 'user' | 'assistant'; content: string }

const STORAGE_KEY = 'mycosync_chat_history'

/**
 * Shared cultivation-assistant chat state, persisted per browser session.
 * Used by both the floating widget and the full-page /chatbot view so they
 * stay in sync and share one conversation history.
 */
export function useChat(errorFallback: string) {
  const locale = useLocale()
  const [messages, setMessages] = React.useState<ChatMsg[]>([])
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY)
      if (saved) setMessages(JSON.parse(saved))
    } catch {
      /* ignore */
    }
  }, [])

  React.useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      /* ignore */
    }
  }, [messages])

  const send = React.useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || pending) return

      setError(null)
      const next: ChatMsg[] = [...messages, { role: 'user', content: trimmed }]
      setMessages(next)
      setPending(true)

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: next, locale }),
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.message || data.error || errorFallback)
          return
        }
        setMessages((m) => [...m, { role: 'assistant', content: data.reply }])
      } catch {
        setError(errorFallback)
      } finally {
        setPending(false)
      }
    },
    [messages, pending, locale, errorFallback]
  )

  const clear = React.useCallback(() => {
    setMessages([])
    setError(null)
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  return { messages, pending, error, send, clear }
}
