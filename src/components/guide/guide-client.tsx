'use client'

import * as React from 'react'
import Link from 'next/link'
import { useLocale } from 'next-intl'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, AlertTriangle, AlertCircle, Info, ArrowRight, Sprout } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { GUIDE_STAGES, type GuideSeverity, type Bi } from '@/lib/guide-content'

const SEVERITY_META: Record<GuideSeverity, { icon: typeof Info; badge: 'destructive' | 'warning' | 'info'; ring: string; label: Bi }> = {
  critical: { icon: AlertTriangle, badge: 'destructive', ring: 'border-l-red-500', label: { en: 'Critical', id: 'Kritis' } },
  warning: { icon: AlertCircle, badge: 'warning', ring: 'border-l-amber-500', label: { en: 'Warning', id: 'Peringatan' } },
  info: { icon: Info, badge: 'info', ring: 'border-l-blue-500', label: { en: 'Info', id: 'Info' } },
}

export function GuideClient() {
  const locale = useLocale()
  const t = (b: Bi) => (locale === 'id' ? b.id : b.en)
  const [open, setOpen] = React.useState<string | null>(GUIDE_STAGES[0].key)

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-brand-500 flex items-center justify-center">
          <Sprout className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            {locale === 'id' ? 'Panduan Budidaya' : 'Cultivation Guide'}
          </h1>
          <p className="text-sm text-neutral-500">
            {locale === 'id'
              ? '6 tahap budidaya jamur tiram, masalah umum, dan penanganannya'
              : '6 stages of oyster mushroom cultivation, common problems, and how to handle them'}
          </p>
        </div>
      </div>

      {/* Stage progress rail */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {GUIDE_STAGES.map((s, i) => (
          <React.Fragment key={s.key}>
            <button
              onClick={() => setOpen(s.key)}
              className={cn(
                'flex-shrink-0 h-8 px-3 rounded-full text-xs font-medium transition-colors',
                open === s.key ? 'bg-brand-500 text-white' : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200'
              )}
            >
              {i + 1}
            </button>
            {i < GUIDE_STAGES.length - 1 && <div className="h-px w-3 bg-neutral-200 flex-shrink-0" />}
          </React.Fragment>
        ))}
      </div>

      <div className="space-y-3">
        {GUIDE_STAGES.map((stage) => {
          const isOpen = open === stage.key
          return (
            <Card key={stage.key} className="overflow-hidden">
              <button
                onClick={() => setOpen(isOpen ? null : stage.key)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-neutral-50/50 transition-colors"
              >
                <div className="pr-4">
                  <h2 className="font-semibold text-neutral-900">{t(stage.title)}</h2>
                  <p className="text-sm text-neutral-500 mt-0.5">{t(stage.summary)}</p>
                </div>
                <ChevronDown className={cn('h-5 w-5 text-neutral-400 flex-shrink-0 transition-transform', isOpen && 'rotate-180')} />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <CardContent className="pt-0 pb-4 space-y-4">
                      {/* Optimal conditions */}
                      <div className="flex flex-wrap gap-2">
                        {stage.conditions.map((c, i) => (
                          <div key={i} className="rounded-lg bg-brand-50 px-3 py-1.5">
                            <span className="text-[11px] text-brand-600">{t(c.label)}</span>
                            <span className="ml-1.5 text-sm font-semibold text-brand-800">{c.value}</span>
                          </div>
                        ))}
                      </div>

                      {/* Problems */}
                      <div className="space-y-3">
                        {stage.problems.map((p, i) => {
                          const meta = SEVERITY_META[p.severity]
                          const steps = locale === 'id' ? p.steps.id : p.steps.en
                          return (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, x: -8 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.05 }}
                              className={cn('rounded-lg border border-neutral-100 border-l-4 bg-white p-3', meta.ring)}
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                <meta.icon className={cn('h-4 w-4', p.severity === 'critical' ? 'text-red-500' : p.severity === 'warning' ? 'text-amber-500' : 'text-blue-500')} />
                                <span className="font-medium text-sm text-neutral-800">{t(p.title)}</span>
                                <Badge variant={meta.badge} className="ml-auto">{t(meta.label)}</Badge>
                              </div>
                              <p className="text-xs text-neutral-500 mb-2">
                                <span className="font-medium text-neutral-600">{locale === 'id' ? 'Penyebab: ' : 'Cause: '}</span>
                                {t(p.cause)}
                              </p>
                              <ol className="space-y-1">
                                {steps.map((step, si) => (
                                  <li key={si} className="flex gap-2 text-xs text-neutral-600">
                                    <span className="flex-shrink-0 h-4 w-4 rounded-full bg-brand-100 text-brand-700 text-[10px] font-semibold flex items-center justify-center mt-0.5">
                                      {si + 1}
                                    </span>
                                    <span>{step}</span>
                                  </li>
                                ))}
                              </ol>
                            </motion.div>
                          )
                        })}
                      </div>

                      {/* Linked dashboard actions */}
                      {stage.actions.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {stage.actions.map((a, i) => (
                            <Link
                              key={i}
                              href={`/${locale}${a.href}`}
                              className="inline-flex items-center gap-1.5 text-sm text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg px-3 py-1.5 transition-colors"
                            >
                              {t(a.label)}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
