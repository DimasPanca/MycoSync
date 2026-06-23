'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { Camera, Lock, ImageOff } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatRelativeTime } from '@/lib/utils'
import type { CameraSnapshot, SubscriptionTier } from '@/db/schema'

type CameraFeedProps = {
  tier: SubscriptionTier
  latestSnapshot: CameraSnapshot | null
}

export function CameraFeed({ tier, latestSnapshot }: CameraFeedProps) {
  const t = useTranslations('camera')
  const tCommon = useTranslations('common')
  const params = useParams()
  const locale = params.locale as string

  const hasAccess = tier === 'pro'

  return (
    <Card>
      <CardHeader className="pb-3 flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          <Camera className="h-4 w-4 text-neutral-400" />
          {t('title')}
        </CardTitle>
        {!hasAccess && (
          <Badge variant="secondary">
            <Lock className="h-3 w-3 mr-1" />
            Pro
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {!hasAccess ? (
          // Locked overlay for non-Pro tiers
          <div className="relative rounded-xl overflow-hidden border border-neutral-200">
            <div className="aspect-video bg-gradient-to-br from-neutral-100 to-neutral-200 flex items-center justify-center">
              <Camera className="h-10 w-10 text-neutral-300" />
            </div>
            <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] flex flex-col items-center justify-center text-center px-4">
              <Lock className="h-6 w-6 text-brand-500 mb-2" />
              <p className="text-sm font-medium text-neutral-700 mb-1">{t('lockedMessage')}</p>
              <Button size="sm" asChild className="mt-2">
                <Link href={`/${locale}/billing`}>{tCommon('upgrade')}</Link>
              </Button>
            </div>
          </div>
        ) : latestSnapshot ? (
          // Pro tier with snapshot
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-neutral-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={latestSnapshot.imageUrl}
                alt="Latest kumbung snapshot"
                className="aspect-video w-full object-cover"
              />
              {latestSnapshot.contaminationScore !== null && (
                <div className="absolute top-2 right-2">
                  <Badge variant={Number(latestSnapshot.contaminationScore) > 0.5 ? 'destructive' : 'success'}>
                    {t('contaminationScore')}: {(Number(latestSnapshot.contaminationScore) * 100).toFixed(0)}%
                  </Badge>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between text-xs text-neutral-500">
              <span>{formatRelativeTime(latestSnapshot.capturedAt.toISOString())}</span>
              {latestSnapshot.growthStageDetected && (
                <Badge variant="info">{latestSnapshot.growthStageDetected}</Badge>
              )}
            </div>
          </div>
        ) : (
          // Pro tier, no snapshot yet
          <div className="flex flex-col items-center py-10 text-center">
            <ImageOff className="h-8 w-8 text-neutral-300 mb-2" />
            <p className="text-sm text-neutral-500">{t('noCamera')}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
