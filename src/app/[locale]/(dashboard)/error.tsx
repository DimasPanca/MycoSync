'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('common')

  React.useEffect(() => {
    console.error('Dashboard error boundary:', error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
      <div className="h-16 w-16 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
        <AlertTriangle className="h-8 w-8 text-red-500" />
      </div>
      <h2 className="text-lg font-semibold text-neutral-800 mb-1">{t('error')}</h2>
      <p className="text-sm text-neutral-500 max-w-sm mb-5">
        {error.message || 'An unexpected error occurred while loading this page.'}
      </p>
      <Button onClick={reset}>
        <RotateCw className="h-4 w-4" />
        {t('retry')}
      </Button>
    </div>
  )
}
