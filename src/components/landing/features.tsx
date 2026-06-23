'use client'

import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { Activity, Zap, Brain, BarChart, Recycle, Bell } from 'lucide-react'

const FEATURE_ICONS = [Activity, Zap, Brain, BarChart, Recycle, Bell]
const FEATURE_KEYS = ['monitoring', 'automation', 'ai', 'harvest', 'waste', 'alerts'] as const

export function LandingFeatures() {
  const t = useTranslations('landing.features')

  return (
    <section id="features" className="py-24 bg-neutral-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-4">{t('title')}</h2>
          <p className="text-lg text-neutral-500 max-w-2xl mx-auto">{t('subtitle')}</p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURE_KEYS.map((key, i) => {
            const Icon = FEATURE_ICONS[i]
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="bg-white rounded-2xl p-6 border border-neutral-200 hover:border-brand-200 hover:shadow-card-hover transition-all duration-300 group"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center mb-4 group-hover:bg-brand-100 transition-colors">
                  <Icon className="h-5 w-5 text-brand-600" />
                </div>
                <h3 className="font-semibold text-neutral-900 mb-2">{t(`${key}.title`)}</h3>
                <p className="text-sm text-neutral-500 leading-relaxed">{t(`${key}.desc`)}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
