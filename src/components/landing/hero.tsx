'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { ArrowRight, Thermometer, Droplets, Wind, Cpu } from 'lucide-react'
import { Button } from '@/components/ui/button'

type LandingHeroProps = { locale: string }

const FLOATING_CARDS = [
  { icon: Thermometer, label: 'Temperature', value: '26.4°C', color: 'text-orange-500', bg: 'bg-orange-50' },
  { icon: Droplets, label: 'Humidity', value: '87%', color: 'text-blue-500', bg: 'bg-blue-50' },
  { icon: Wind, label: 'CO₂', value: '820 ppm', color: 'text-purple-500', bg: 'bg-purple-50' },
  { icon: Cpu, label: 'Actuators', value: 'Auto', color: 'text-brand-600', bg: 'bg-brand-50' },
]

export function LandingHero({ locale }: LandingHeroProps) {
  const t = useTranslations('landing.hero')
  const tAuth = useTranslations('auth')

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-gradient-to-br from-brand-50 via-white to-white pt-16">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-brand-100 opacity-40 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-96 h-96 rounded-full bg-brand-200 opacity-20 blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Text */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-100 text-brand-700 text-sm font-medium mb-6"
            >
              <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
              Smart IoT Cultivation Platform
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-neutral-900 leading-tight tracking-tight mb-6">
              {t('title').split(',').map((part, i) => (
                i === 0
                  ? <span key={i}>{part},<br /></span>
                  : <span key={i} className="text-brand-600">{part}</span>
              ))}
            </h1>

            <p className="text-lg text-neutral-600 mb-8 max-w-lg leading-relaxed">
              {t('subtitle')}
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button size="lg" asChild className="group">
                <Link href={`/${locale}/register`}>
                  {t('cta')}
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href={`/${locale}/login`}>{t('demo')}</Link>
              </Button>
            </div>

            {/* Stats row */}
            <div className="flex flex-wrap gap-6 mt-10">
              {[
                { value: '500+', label: t('stats.farms') },
                { value: '99.9%', label: t('stats.uptime') },
                { value: '50K+', label: t('stats.harvests') },
                { value: '±0.1°C', label: t('stats.accuracy') },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-bold text-brand-700">{stat.value}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: Dashboard preview */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3, duration: 0.8, ease: 'easeOut' }}
            className="relative"
          >
            {/* Main dashboard card */}
            <div className="relative bg-white rounded-3xl shadow-xl border border-neutral-100 p-6 overflow-hidden">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-sm text-neutral-500">Kumbung A1 — Active Batch</p>
                  <p className="font-semibold text-neutral-900">Fruiting Stage — Day 5</p>
                </div>
                <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>
              </div>

              {/* Sensor grid */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                {FLOATING_CARDS.map((card, i) => (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.1, duration: 0.4 }}
                    className={`${card.bg} rounded-xl p-3`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <card.icon className={`h-4 w-4 ${card.color}`} />
                      <span className="text-xs text-neutral-500">{card.label}</span>
                    </div>
                    <p className="text-xl font-bold text-neutral-800">{card.value}</p>
                  </motion.div>
                ))}
              </div>

              {/* Fake chart */}
              <div className="h-20 bg-brand-50 rounded-xl flex items-end px-3 pb-3 gap-1 overflow-hidden">
                {[40, 55, 48, 62, 70, 65, 80, 72, 68, 75, 82, 78].map((h, i) => (
                  <motion.div
                    key={i}
                    initial={{ height: 0 }}
                    animate={{ height: `${h}%` }}
                    transition={{ delay: 0.8 + i * 0.04, duration: 0.4, ease: 'easeOut' }}
                    className="flex-1 bg-brand-400 rounded-sm opacity-70"
                  />
                ))}
              </div>
              <p className="text-xs text-neutral-400 mt-2">Humidity trend — last 6 hours</p>
            </div>

            {/* Floating alert badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.5, type: 'spring' }}
              className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-lg border border-neutral-100 px-3 py-2"
            >
              <p className="text-xs font-semibold text-neutral-700">🌱 Harvest ready in 2 days</p>
              <p className="text-[10px] text-neutral-400">AI prediction — 94% confidence</p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
