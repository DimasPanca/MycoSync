'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { Plus, Package, Leaf, Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function DashboardQuickActions() {
  const t = useTranslations('dashboard')
  const params = useParams()
  const locale = params.locale as string

  const actions = [
    { label: t('addKumbung'), href: `/${locale}/kumbung/new`, icon: Plus, variant: 'default' as const },
    { label: t('newBatch'), href: `/${locale}/batches/new`, icon: Package, variant: 'outline' as const },
    { label: t('recordHarvest'), href: `/${locale}/harvest/new`, icon: Leaf, variant: 'outline' as const },
    { label: t('viewAlerts'), href: `/${locale}/alerts`, icon: Bell, variant: 'outline' as const },
  ]

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button key={action.label} variant={action.variant} size="sm" asChild>
          <Link href={action.href}>
            <action.icon className="h-4 w-4" />
            {action.label}
          </Link>
        </Button>
      ))}
    </div>
  )
}
