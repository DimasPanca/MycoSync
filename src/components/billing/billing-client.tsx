'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Check, X, Sparkles, Crown, Leaf } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/stores/toast'
import { cn } from '@/lib/utils'
import { changePlanAction } from '@/app/actions/subscription'
import { TIER_FEATURES, type SubscriptionTier } from '@/db/schema'

type Props = {
  currentTier: SubscriptionTier
  status: string
  kumbungUsed: number
  trialEndsAt: string | null
  canManage: boolean
}

const TIER_META: Record<SubscriptionTier, { name: string; icon: typeof Leaf; accent: string }> = {
  starter: { name: 'Starter', icon: Leaf, accent: 'text-neutral-600' },
  smart: { name: 'Smart', icon: Sparkles, accent: 'text-brand-600' },
  pro: { name: 'Pro', icon: Crown, accent: 'text-amber-600' },
}

const FEATURE_ROWS: { key: keyof typeof TIER_FEATURES.starter; label: string; type: 'bool' | 'num' }[] = [
  { key: 'maxKumbung', label: 'Max Kumbung', type: 'num' },
  { key: 'dataRetentionDays', label: 'Data Retention (days)', type: 'num' },
  { key: 'hasChatbot', label: 'AI Chatbot Assistant', type: 'bool' },
  { key: 'hasAI', label: 'AI Recommendations', type: 'bool' },
  { key: 'hasAdvancedReports', label: 'Advanced Reports & Export', type: 'bool' },
  { key: 'hasComputerVision', label: 'Computer Vision Detection', type: 'bool' },
]

const TIERS: SubscriptionTier[] = ['starter', 'smart', 'pro']

export function BillingClient({ currentTier, status, kumbungUsed, trialEndsAt, canManage }: Props) {
  const t = useTranslations('billing')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const { toast } = useToast()
  const [pendingTier, setPendingTier] = React.useState<SubscriptionTier | null>(null)

  const tierOrder = (tier: SubscriptionTier) => TIERS.indexOf(tier)

  async function changePlan(tier: SubscriptionTier) {
    if (tier === currentTier || !canManage) return
    setPendingTier(tier)
    try {
      const res = await changePlanAction(tier)
      if (!res.success) {
        toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
        return
      }
      if (res.mode === 'checkout' && res.checkoutUrl) {
        window.location.href = res.checkoutUrl
        return
      }
      toast({ title: `Switched to ${TIER_META[tier].name}`, variant: 'success' })
      router.refresh()
    } finally {
      setPendingTier(null)
    }
  }

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>

      {/* Current plan */}
      <Card>
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {React.createElement(TIER_META[currentTier].icon, {
              className: cn('h-8 w-8', TIER_META[currentTier].accent),
            })}
            <div>
              <p className="text-xs text-neutral-500">{t('currentPlan')}</p>
              <div className="flex items-center gap-2 text-xl font-bold text-neutral-900">
                {TIER_META[currentTier].name}
                <Badge variant={status === 'trial' ? 'warning' : 'success'}>
                  {status}
                </Badge>
              </div>
            </div>
          </div>
          <div className="text-sm text-neutral-500">
            <p>{t('kumbungUsed', { used: kumbungUsed, max: TIER_FEATURES[currentTier].maxKumbung })}</p>
            {trialEndsAt && status === 'trial' && (
              <p className="text-xs text-amber-600 mt-0.5">{t('trialEnds', { date: trialEndsAt })}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {!canManage && (
        <p className="text-xs text-neutral-500 bg-neutral-50 rounded-lg px-3 py-2">
          Only organization admins can change the subscription plan.
        </p>
      )}

      {/* Plan cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        {TIERS.map((tier, i) => {
          const meta = TIER_META[tier]
          const feat = TIER_FEATURES[tier]
          const isCurrent = tier === currentTier
          const isUpgrade = tierOrder(tier) > tierOrder(currentTier)
          return (
            <motion.div key={tier} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className={cn('h-full', isCurrent && 'ring-2 ring-brand-500')}>
                <CardContent className="p-5 flex flex-col h-full">
                  <div className="flex items-center gap-2 mb-1">
                    <meta.icon className={cn('h-5 w-5', meta.accent)} />
                    <h3 className="font-semibold text-neutral-900">{meta.name}</h3>
                    {tier === 'smart' && <Badge variant="default" className="ml-auto">Popular</Badge>}
                  </div>
                  <p className="text-2xl font-bold text-neutral-900 mb-4">
                    {feat.priceMonthly === 0 ? 'Free' : `$${feat.priceMonthly}`}
                    {feat.priceMonthly > 0 && <span className="text-sm font-normal text-neutral-400">/mo</span>}
                  </p>
                  <ul className="space-y-1.5 text-sm text-neutral-600 flex-1">
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-brand-500" /> {feat.maxKumbung} kumbung</li>
                    <li className="flex items-center gap-2"><Check className="h-4 w-4 text-brand-500" /> {feat.dataRetentionDays}-day history</li>
                    {feat.hasChatbot && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-brand-500" /> AI chatbot</li>}
                    {feat.hasAdvancedReports && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-brand-500" /> Advanced reports</li>}
                    {feat.hasComputerVision && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-brand-500" /> Computer vision</li>}
                  </ul>
                  <Button
                    className="mt-4 w-full"
                    variant={isCurrent ? 'muted' : isUpgrade ? 'default' : 'outline'}
                    disabled={isCurrent || !canManage || pendingTier !== null}
                    loading={pendingTier === tier}
                    onClick={() => changePlan(tier)}
                  >
                    {isCurrent ? t('currentPlan') : isUpgrade ? `Upgrade to ${meta.name}` : `Switch to ${meta.name}`}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </div>

      {/* Feature comparison */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-100">
                <th className="text-left py-3 px-4 font-medium text-neutral-500">Feature</th>
                {TIERS.map((tier) => (
                  <th key={tier} className={cn('py-3 px-4 font-semibold', tier === currentTier ? 'text-brand-700' : 'text-neutral-700')}>
                    {TIER_META[tier].name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURE_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-neutral-50 last:border-0">
                  <td className="py-2.5 px-4 text-neutral-600">{row.label}</td>
                  {TIERS.map((tier) => {
                    const val = TIER_FEATURES[tier][row.key]
                    return (
                      <td key={tier} className="py-2.5 px-4 text-center">
                        {row.type === 'num' ? (
                          <span className="text-neutral-800 font-medium">{val as number}</span>
                        ) : val ? (
                          <Check className="h-4 w-4 text-brand-500 mx-auto" />
                        ) : (
                          <X className="h-4 w-4 text-neutral-300 mx-auto" />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <p className="text-[11px] text-neutral-400 text-center">
        Payments via Stripe (test mode). When Stripe keys are configured, upgrades open Stripe Checkout;
        otherwise plan changes apply instantly for demo.
      </p>
    </div>
  )
}
