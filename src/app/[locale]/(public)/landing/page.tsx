import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { getLocale } from 'next-intl/server'
import { LandingHero } from '@/components/landing/hero'
import { LandingFeatures } from '@/components/landing/features'
import { LandingPricing } from '@/components/landing/pricing'
import { LandingCTA } from '@/components/landing/cta'
import { LandingNav } from '@/components/landing/nav'

export default async function LandingPage() {
  const locale = await getLocale()

  return (
    <div className="min-h-screen bg-white">
      <LandingNav locale={locale} />
      <LandingHero locale={locale} />
      <LandingFeatures />
      <LandingPricing locale={locale} />
      <LandingCTA locale={locale} />
      <footer className="border-t border-neutral-200 py-8 text-center text-sm text-neutral-500">
        © {new Date().getFullYear()} MycoSync. Built for sustainable mushroom cultivation.
      </footer>
    </div>
  )
}
