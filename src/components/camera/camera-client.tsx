'use client'

import * as React from 'react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import { motion } from 'framer-motion'
import { Camera, Lock, Upload, Loader2, ImageIcon, AlertTriangle, CheckCircle2, ScanLine } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  BAGLOG_CLASSES,
  classLabel,
  classRecommendation,
  type BaglogClass,
} from '@/lib/vision-classes'
import type { CVResult, SubscriptionTier } from '@/db/schema'

type Analysis = {
  id: string
  previewUrl: string
  result: CVResult
  topClass: BaglogClass
}

export function CameraClient({ tier, locale }: { tier: SubscriptionTier; locale: string }) {
  const t = useTranslations('camera')
  const tCommon = useTranslations('common')
  const activeLocale = useLocale()

  const hasAccess = tier === 'pro'

  const [file, setFile] = React.useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [analyzing, setAnalyzing] = React.useState(false)
  const [current, setCurrent] = React.useState<Analysis | null>(null)
  const [history, setHistory] = React.useState<Analysis[]>([])
  const [error, setError] = React.useState<string | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  function pickFile(f: File | null) {
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }
    setError(null)
    setCurrent(null)
    setFile(f)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(f)
    })
  }

  async function analyze() {
    if (!file || analyzing) return
    setAnalyzing(true)
    setError(null)
    try {
      const fd = new FormData()
      fd.append('image', file)
      const res = await fetch('/api/ai/vision', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || data.error || tCommon('error'))
        return
      }
      const analysis: Analysis = {
        id: crypto.randomUUID(),
        previewUrl: previewUrl!,
        result: data.result,
        topClass: data.topClass,
      }
      setCurrent(analysis)
      setHistory((h) => [analysis, ...h].slice(0, 8))
      // Preview now owned by history entry; detach so re-upload doesn't revoke it
      setPreviewUrl(null)
      setFile(null)
    } catch {
      setError(tCommon('error'))
    } finally {
      setAnalyzing(false)
    }
  }

  if (!hasAccess) {
    return (
      <div className="p-4 lg:p-6 max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-neutral-900 mb-5">{t('title')}</h1>
        <Card>
          <CardContent className="py-14 flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-2xl bg-brand-100 flex items-center justify-center mb-4">
              <Lock className="h-8 w-8 text-brand-500" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-800 mb-1">{t('title')}</h2>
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
    <div className="p-4 lg:p-6 space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
        <Badge variant="default">Pro</Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Upload + analyze */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ScanLine className="h-4 w-4 text-brand-500" />
              {t('analyze')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />

            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                pickFile(e.dataTransfer.files?.[0] ?? null)
              }}
              className={cn(
                'relative rounded-xl border-2 border-dashed border-neutral-200 hover:border-brand-300 transition-colors cursor-pointer overflow-hidden',
                previewUrl ? 'aspect-video' : 'py-12'
              )}
            >
              {previewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Baglog preview" className="absolute inset-0 w-full h-full object-cover" />
                  {analyzing && (
                    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white">
                      <Loader2 className="h-8 w-8 animate-spin mb-2" />
                      <p className="text-sm font-medium">Analyzing...</p>
                      <motion.div
                        className="absolute left-0 right-0 h-0.5 bg-brand-400 shadow-[0_0_12px_2px] shadow-brand-400"
                        animate={{ top: ['10%', '90%', '10%'] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center text-center text-neutral-400">
                  <Upload className="h-8 w-8 mb-2" />
                  <p className="text-sm text-neutral-500 font-medium">Upload baglog image</p>
                  <p className="text-xs">Click or drag & drop</p>
                </div>
              )}
            </div>

            {error && (
              <p className="text-xs text-red-500 bg-red-50 rounded-lg py-2 px-3">{error}</p>
            )}

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => inputRef.current?.click()} disabled={analyzing}>
                <ImageIcon className="h-4 w-4" />
                {previewUrl ? 'Change' : 'Select'}
              </Button>
              <Button className="flex-1" onClick={analyze} disabled={!file || analyzing} loading={analyzing}>
                {!analyzing && <ScanLine className="h-4 w-4" />}
                {t('analyze')}
              </Button>
            </div>

            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Placeholder model (mock inference). Production wires the on-edge TFLite
              classifier to the same API contract.
            </p>
          </CardContent>
        </Card>

        {/* Result */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t('latestSnapshot')}</CardTitle>
          </CardHeader>
          <CardContent>
            {current ? (
              <ResultView analysis={current} locale={activeLocale} t={t} />
            ) : (
              <div className="flex flex-col items-center py-12 text-center text-neutral-400">
                <ScanLine className="h-8 w-8 mb-2" />
                <p className="text-sm">Upload and analyze a baglog image to see results</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* History */}
      {history.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t('history')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {history.map((h) => {
                const info = BAGLOG_CLASSES[h.topClass]
                return (
                  <button
                    key={h.id}
                    onClick={() => setCurrent(h)}
                    className="group text-left"
                  >
                    <div className="relative aspect-square rounded-lg overflow-hidden border border-neutral-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={h.previewUrl} alt={h.topClass} className="w-full h-full object-cover" />
                      <span className={cn('absolute top-1 left-1 h-2.5 w-2.5 rounded-full ring-2 ring-white', info.healthy ? 'bg-emerald-500' : 'bg-red-500')} />
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1 truncate">{classLabel(h.topClass, activeLocale)}</p>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function ResultView({
  analysis,
  locale,
  t,
}: {
  analysis: Analysis
  locale: string
  t: ReturnType<typeof useTranslations>
}) {
  const info = BAGLOG_CLASSES[analysis.topClass]
  const conf = Math.round(analysis.result.overallConfidence * 100)

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-neutral-200 aspect-video">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={analysis.previewUrl} alt={analysis.topClass} className="w-full h-full object-cover" />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {info.healthy ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-red-500" />
          )}
          <span className="font-semibold text-neutral-800">{classLabel(analysis.topClass, locale)}</span>
        </div>
        <Badge variant={info.tone}>{conf}% confidence</Badge>
      </div>

      <div className={cn('rounded-lg p-3 text-sm', info.healthy ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900')}>
        {classRecommendation(analysis.topClass, locale)}
      </div>

      {/* Detection breakdown */}
      <div>
        <p className="text-xs font-medium text-neutral-500 mb-2">{t('detections')}</p>
        <div className="space-y-1.5">
          {analysis.result.detections.map((d) => {
            const pct = Math.round(d.confidence * 100)
            return (
              <div key={d.label} className="flex items-center gap-2">
                <span className="text-xs text-neutral-600 w-32 truncate">
                  {classLabel(d.label as BaglogClass, locale)}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                  <div className="h-full rounded-full bg-brand-400" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs text-neutral-400 w-9 text-right">{pct}%</span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-[11px] text-neutral-400">
        {t('growthStage')}: {analysis.result.modelVersion} · {new Date(analysis.result.analyzedAt).toLocaleString()}
      </p>
    </motion.div>
  )
}
