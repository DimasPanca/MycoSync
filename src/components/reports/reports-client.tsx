'use client'

import * as React from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { FileText, FileSpreadsheet, FileDown, TrendingUp, Scale, Percent, Wallet } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatCurrency, cn } from '@/lib/utils'
import { exportReportCSV, exportReportXLSX, exportReportPDF } from '@/lib/export-utils'
import type { ReportData } from '@/lib/reports'

type MonthOption = { value: string; label: string }

export function ReportsClient({
  report,
  monthOptions,
}: {
  report: ReportData
  monthOptions: MonthOption[]
}) {
  const t = useTranslations('reports')
  const router = useRouter()
  const pathname = usePathname()
  const [exporting, setExporting] = React.useState<string | null>(null)

  function changeMonth(value: string) {
    router.push(`${pathname}?month=${value}`)
  }

  async function runExport(kind: 'pdf' | 'xlsx' | 'csv') {
    setExporting(kind)
    try {
      if (kind === 'csv') exportReportCSV(report)
      else if (kind === 'xlsx') await exportReportXLSX(report)
      else await exportReportPDF(report)
    } finally {
      setExporting(null)
    }
  }

  const roiPositive = report.roi.roiPercent >= 0

  const summaryCards = [
    { label: 'Harvest', value: `${report.summary.totalHarvestKg.toFixed(1)} kg`, icon: Scale, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: 'Revenue', value: formatCurrency(report.summary.totalRevenue), icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Success Rate', value: `${report.summary.successRate.toFixed(0)}%`, icon: Percent, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'ROI', value: `${report.roi.roiPercent.toFixed(0)}%`, icon: TrendingUp, color: roiPositive ? 'text-emerald-600' : 'text-red-600', bg: roiPositive ? 'bg-emerald-50' : 'bg-red-50' },
  ]

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>
          <p className="text-sm text-neutral-500">{report.monthLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={report.month} onValueChange={changeMonth}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Export bar */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => runExport('pdf')} loading={exporting === 'pdf'}>
          <FileText className="h-4 w-4" />
          {t('export')}
        </Button>
        <Button variant="outline" size="sm" onClick={() => runExport('xlsx')} loading={exporting === 'xlsx'}>
          <FileSpreadsheet className="h-4 w-4" />
          Excel (.xlsx)
        </Button>
        <Button variant="outline" size="sm" onClick={() => runExport('csv')} loading={exporting === 'csv'}>
          <FileDown className="h-4 w-4" />
          {t('exportCsv')}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {summaryCards.map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <CardContent className="p-4">
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center mb-3', c.bg)}>
                  <c.icon className={cn('h-4 w-4', c.color)} />
                </div>
                <p className="text-2xl font-bold text-neutral-900">{c.value}</p>
                <p className="text-xs text-neutral-500 mt-0.5">{c.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Revenue & yield trend */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t('yieldTrend')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={report.trend} margin={{ left: -10, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#999" />
                <YAxis tick={{ fontSize: 12 }} stroke="#999" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="harvestKg" name="Harvest (kg)" stroke="#508D4E" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Batch success trend */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t('batchPerformance')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={report.trend} margin={{ left: -10, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#999" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#999" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name="Completed" fill="#508D4E" radius={[3, 3, 0, 0]} />
                <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ROI breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t('revenueReport')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <RoiStat label="Revenue" value={formatCurrency(report.roi.revenue)} />
            <RoiStat label="Cost" value={formatCurrency(report.roi.cost)} />
            <RoiStat label="Profit" value={formatCurrency(report.roi.profit)} tone={roiPositive ? 'pos' : 'neg'} />
            <RoiStat label="ROI" value={`${report.roi.roiPercent.toFixed(1)}%`} tone={roiPositive ? 'pos' : 'neg'} />
          </div>
          <p className="text-[11px] text-neutral-400 mt-3">
            Cost model: baglog {formatCurrency(report.roi.baglogCost)} + operational {formatCurrency(report.roi.operationalCost)}.
          </p>
        </CardContent>
      </Card>

      {/* Per-member breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Per-Member Report</CardTitle>
        </CardHeader>
        <CardContent>
          {report.members.length === 0 ? (
            <p className="text-sm text-neutral-400 py-6 text-center">No harvest activity this month</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-neutral-500 border-b border-neutral-100">
                    <th className="py-2 pr-4 font-medium">Member</th>
                    <th className="py-2 pr-4 font-medium">Role</th>
                    <th className="py-2 pr-4 font-medium">Harvests</th>
                    <th className="py-2 pr-4 font-medium">Weight</th>
                    <th className="py-2 font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {report.members.map((m) => (
                    <tr key={m.userId} className="border-b border-neutral-50 last:border-0">
                      <td className="py-2 pr-4 font-medium text-neutral-800">{m.name}</td>
                      <td className="py-2 pr-4"><Badge variant="secondary">{m.role}</Badge></td>
                      <td className="py-2 pr-4 text-neutral-600">{m.harvestCount}</td>
                      <td className="py-2 pr-4 text-neutral-700">{m.totalWeightKg.toFixed(1)} kg</td>
                      <td className="py-2 text-neutral-700">{formatCurrency(m.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function RoiStat({ label, value, tone }: { label: string; value: string; tone?: 'pos' | 'neg' }) {
  return (
    <div>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className={cn('text-lg font-bold', tone === 'pos' ? 'text-emerald-600' : tone === 'neg' ? 'text-red-600' : 'text-neutral-900')}>
        {value}
      </p>
    </div>
  )
}
