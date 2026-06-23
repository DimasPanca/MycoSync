import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { formatRelativeTime } from '@/lib/utils'
import type { Alert } from '@/db/schema'

function SeverityIcon({ severity }: { severity: Alert['severity'] }) {
  if (severity === 'critical') return <AlertTriangle className="h-4 w-4 text-red-500" />
  if (severity === 'warning') return <AlertTriangle className="h-4 w-4 text-amber-500" />
  return <Info className="h-4 w-4 text-blue-500" />
}

export function DashboardRecentAlerts({ alerts, locale }: { alerts: Alert[]; locale?: string }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Recent Alerts</CardTitle>
        <Button size="sm" variant="outline" asChild>
          <Link href={`/${locale ?? 'en'}/alerts`}>View all</Link>
        </Button>
      </CardHeader>
      <CardContent className="pt-0">
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-400 mb-2" />
            <p className="text-sm text-neutral-500">No open alerts — all good!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100 transition-colors">
                <SeverityIcon severity={alert.severity} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-800 truncate">{alert.title}</p>
                  <p className="text-xs text-neutral-500">{formatRelativeTime(alert.createdAt.toISOString())}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
