'use client'

import * as React from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Send, Sparkles, Lock, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useChat } from '@/hooks/use-chat'
import type { SubscriptionTier } from '@/db/schema'

const TIER_ORDER: SubscriptionTier[] = ['starter', 'smart', 'pro']

export function ChatbotPageClient({ tier, locale }: { tier: SubscriptionTier; locale: string }) {
  const t = useTranslations('chatbot')
  const tCommon = useTranslations('common')
  const [input, setInput] = React.useState('')
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const { messages, pending, error, send: sendMsg, clear } = useChat(tCommon('error'))

  const hasAccess = TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf('smart')

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, pending])

  const suggestions = t.raw('suggestions') as string[]

  function send(text: string) {
    setInput('')
    void sendMsg(text)
  }

  if (!hasAccess) {
    return (
      <div className="p-4 lg:p-6 max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-neutral-900 mb-5">{t('title')}</h1>
        <Card>
          <CardContent className="py-14 flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-brand-500" />
            </div>
            <p className="text-sm text-neutral-500 max-w-sm mb-5">{t('lockedMessage')}</p>
            <Button asChild>
              <Link href={`/${locale}/billing`}>{tCommon('upgrade')}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 lg:px-6 py-4 border-b border-neutral-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-brand-500 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-neutral-900 leading-tight">MycoBot</h1>
            <p className="text-xs text-neutral-500">{t('title')}</p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button variant="muted" size="sm" onClick={clear}>
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 lg:px-6 py-5 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-10">
            <div className="inline-flex h-14 w-14 rounded-full bg-brand-100 items-center justify-center mb-4">
              <Sparkles className="h-7 w-7 text-brand-600" />
            </div>
            <p className="text-sm text-neutral-500 mb-5 max-w-sm mx-auto">{t('placeholder')}</p>
            <div className="grid sm:grid-cols-2 gap-2 max-w-lg mx-auto">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  className="text-left text-sm px-4 py-3 rounded-xl bg-white border border-neutral-200 text-neutral-600 hover:border-brand-300 hover:text-brand-700 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div
              className={cn(
                'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap break-words',
                m.role === 'user'
                  ? 'bg-brand-500 text-white rounded-br-sm'
                  : 'bg-white border border-neutral-200 text-neutral-700 rounded-bl-sm'
              )}
            >
              {m.content}
            </div>
          </div>
        ))}

        {pending && (
          <div className="flex justify-start">
            <div className="bg-white border border-neutral-200 rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="h-2 w-2 rounded-full bg-neutral-300"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="text-center text-xs text-red-500 bg-red-50 rounded-lg py-2 px-3 max-w-md mx-auto">{error}</div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
        className="border-t border-neutral-100 p-3 lg:px-6 flex items-end gap-2 bg-white"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(input)
            }
          }}
          rows={1}
          placeholder={t('placeholder')}
          className="flex-1 resize-none max-h-32 rounded-lg border border-neutral-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
        />
        <Button type="submit" size="icon" disabled={!input.trim() || pending} aria-label={t('send')}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  )
}
