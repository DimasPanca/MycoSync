'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'

type LandingPricingProps = { locale: string }

const TIERS = ['starter', 'smart', 'pro'] as const

export function LandingPricing({ locale }: LandingPricingProps) {
  const t = useTranslations('landing.pricing')

  return (
    <section id="pricing" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-4">{t('title')}</h2>
          <p className="text-lg text-neutral-500">{t('subtitle')}</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {TIERS.map((tier, i) => {
            const isPopular = tier === 'smart'
            return (
              <motion.div
                key={tier}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className={`relative rounded-2xl p-8 ${
                  isPopular
                    ? 'bg-brand-900 text-white shadow-xl scale-105'
                    : 'bg-white border border-neutral-200'
                }`}
              >
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-brand-400 text-brand-900 text-xs font-bold px-3 py-1 rounded-full">
                      {t('popular')}
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className={`text-lg font-bold mb-1 ${isPopular ? 'text-white' : 'text-neutral-900'}`}>
                    {t(`${tier}.name`)}
                  </h3>
                  <p className={`text-sm mb-4 ${isPopular ? 'text-brand-200' : 'text-neutral-500'}`}>
                    {t(`${tier}.desc`)}
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-4xl font-bold ${isPopular ? 'text-white' : 'text-neutral-900'}`}>
                      {t(`${tier}.price`)}
                    </span>
                    {tier !== 'starter' && (
                      <span className={`text-sm ${isPopular ? 'text-brand-200' : 'text-neutral-500'}`}>
                        {t(`${tier}.period`)}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="space-y-3 mb-8">
                  {(t.raw(`${tier}.features`) as string[]).map((feature: string) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className={`h-4 w-4 mt-0.5 flex-shrink-0 ${isPopular ? 'text-brand-300' : 'text-brand-500'}`} />
                      <span className={`text-sm ${isPopular ? 'text-brand-100' : 'text-neutral-600'}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  asChild
                  className="w-full"
                  variant={isPopular ? 'secondary' : 'default'}
                >
                  <Link href={`/${locale}/register`}>{t('getStarted')}</Link>
                </Button>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
