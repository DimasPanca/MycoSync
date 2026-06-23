'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageSquare, X, Send, Sparkles, Lock, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useChat } from '@/hooks/use-chat'
import type { SubscriptionTier } from '@/db/schema'

const TIER_ORDER: SubscriptionTier[] = ['starter', 'smart', 'pro']

export function ChatbotWidget({ tier, locale }: { tier: SubscriptionTier; locale: string }) {
  const t = useTranslations('chatbot')
  const tCommon = useTranslations('common')
  const [open, setOpen] = React.useState(false)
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

  return (
    <>
      {/* Floating launcher */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.4, type: 'spring', stiffness: 260, damping: 20 }}
        onClick={() => setOpen((v) => !v)}
        aria-label={t('title')}
        className={cn(
          'fixed z-50 bottom-20 right-4 lg:bottom-6 lg:right-6 h-14 w-14 rounded-full shadow-lg flex items-center justify-center transition-colors',
          'bg-brand-500 text-white hover:bg-brand-600'
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
              <X className="h-6 w-6" />
            </motion.span>
          ) : (
            <motion.span key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
              <MessageSquare className="h-6 w-6" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="fixed z-50 bottom-36 right-4 lg:bottom-24 lg:right-6 w-[calc(100vw-2rem)] max-w-sm h-[32rem] max-h-[70vh] bg-white rounded-2xl shadow-2xl border border-neutral-200 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-brand-500 text-white flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight">MycoBot</p>
                  <p className="text-[11px] text-white/80 leading-tight">{t('title')}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && hasAccess && (
                  <button onClick={clear} aria-label="Clear" className="p-1.5 rounded-md hover:bg-white/20 transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button onClick={() => setOpen(false)} aria-label={tCommon('close')} className="p-1.5 rounded-md hover:bg-white/20 transition-colors">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {!hasAccess ? (
              <LockedState locale={locale} message={t('lockedMessage')} upgrade={tCommon('upgrade')} />
            ) : (
              <>
                {/* Messages */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-neutral-50">
                  {messages.length === 0 && (
                    <div className="text-center py-6">
                      <div className="inline-flex h-12 w-12 rounded-full bg-brand-100 items-center justify-center mb-3">
                        <Sparkles className="h-6 w-6 text-brand-600" />
                      </div>
                      <p className="text-sm text-neutral-500 mb-4 px-2">{t('placeholder')}</p>
                      <div className="flex flex-col gap-2">
                        {suggestions.map((s, i) => (
                          <button
                            key={i}
                            onClick={() => send(s)}
                            className="text-left text-xs px-3 py-2 rounded-lg bg-white border border-neutral-200 text-neutral-600 hover:border-brand-300 hover:text-brand-700 transition-colors"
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
                          'max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words',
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
                      <div className="bg-white border border-neutral-200 rounded-2xl rounded-bl-sm px-3 py-2.5">
                        <TypingDots />
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="text-center text-xs text-red-500 bg-red-50 rounded-lg py-2 px-3">{error}</div>
                  )}
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    send(input)
                  }}
                  className="flex-shrink-0 border-t border-neutral-100 p-2.5 flex items-end gap-2 bg-white"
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
                    className="flex-1 resize-none max-h-24 rounded-lg border border-neutral-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  />
                  <Button type="submit" size="icon" disabled={!input.trim() || pending} aria-label={t('send')}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function LockedState({ locale, message, upgrade }: { locale: string; message: string; upgrade: string }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 bg-neutral-50">
      <div className="h-14 w-14 rounded-full bg-brand-100 flex items-center justify-center mb-4">
        <Lock className="h-7 w-7 text-brand-500" />
      </div>
      <p className="text-sm text-neutral-600 mb-4">{message}</p>
      <Button asChild size="sm">
        <Link href={`/${locale}/billing`}>{upgrade}</Link>
      </Button>
    </div>
  )
}

function TypingDots() {
  return (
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
  )
}
