'use client'

import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { Building2, Wifi, Package, Leaf, Bell } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

type Stats = {
  totalKumbung: number
  onlineKumbung: number
  activeBatches: number
  todayHarvestKg: number
  openAlerts: number
}

export function DashboardStats({ stats }: { stats: Stats }) {
  const t = useTranslations('dashboard')

  const items = [
    { label: t('totalKumbung'), value: stats.totalKumbung, icon: Building2, color: 'text-brand-600', bg: 'bg-brand-50' },
    { label: t('onlineKumbung'), value: stats.onlineKumbung, icon: Wifi, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: t('activeBatches'), value: stats.activeBatches, icon: Package, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: t('todayHarvest'), value: `${stats.todayHarvestKg.toFixed(1)} kg`, icon: Leaf, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: t('openAlerts'), value: stats.openAlerts, icon: Bell, color: stats.openAlerts > 0 ? 'text-red-600' : 'text-neutral-400', bg: stats.openAlerts > 0 ? 'bg-red-50' : 'bg-neutral-50' },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {items.map((item, i) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06, duration: 0.4 }}
        >
          <Card className="hover:shadow-card-hover transition-shadow">
            <CardContent className="p-4">
              <div className={`w-8 h-8 rounded-lg ${item.bg} flex items-center justify-center mb-3`}>
                <item.icon className={`h-4 w-4 ${item.color}`} />
              </div>
              <p className="text-2xl font-bold text-neutral-900">{item.value}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{item.label}</p>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  )
}
