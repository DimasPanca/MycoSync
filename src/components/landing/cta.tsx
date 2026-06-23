'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

type LandingCTAProps = { locale: string }

export function LandingCTA({ locale }: LandingCTAProps) {
  const t = useTranslations('landing.cta')
  const tAuth = useTranslations('auth')

  return (
    <section className="py-24 bg-brand-900 overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-64 h-64 rounded-full bg-brand-700 opacity-30 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-brand-800 opacity-20 blur-3xl" />
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">{t('title')}</h2>
          <p className="text-lg text-brand-200 mb-8">{t('subtitle')}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" variant="secondary" asChild className="group">
              <Link href={`/${locale}/register`}>
                {t('button')}
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="border-brand-600 text-brand-100 hover:bg-brand-800">
              <Link href={`/${locale}/login`}>{tAuth('signIn')}</Link>
            </Button>
          </div>
          <p className="text-sm text-brand-400 mt-4">{tAuth('trial')}</p>
        </motion.div>
      </div>
    </section>
  )
}
