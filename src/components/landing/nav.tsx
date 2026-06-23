'use client'

import * as React from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Menu, X, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type LandingNavProps = { locale: string }

export function LandingNav({ locale }: LandingNavProps) {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  function switchLocale() {
    const newLocale = locale === 'en' ? 'id' : 'en'
    window.location.href = `/${newLocale}/landing`
  }

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled ? 'bg-white/95 backdrop-blur-sm shadow-sm' : 'bg-transparent'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href={`/${locale}/landing`} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <span className="font-bold text-brand-900 text-lg">MycoSync</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-neutral-600 hover:text-brand-700 transition-colors">
              Features
            </a>
            <a href="#pricing" className="text-sm text-neutral-600 hover:text-brand-700 transition-colors">
              Pricing
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={switchLocale} title="Switch language">
              <Globe className="h-4 w-4" />
            </Button>
            <Button variant="ghost" asChild>
              <Link href={`/${locale}/login`}>{t('signIn')}</Link>
            </Button>
            <Button asChild>
              <Link href={`/${locale}/register`}>{t('signUp')}</Link>
            </Button>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg text-neutral-600 hover:bg-neutral-100"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-white border-t border-neutral-100 px-4 py-4 space-y-3">
          <a href="#features" onClick={() => setOpen(false)} className="block text-sm text-neutral-600 py-2">Features</a>
          <a href="#pricing" onClick={() => setOpen(false)} className="block text-sm text-neutral-600 py-2">Pricing</a>
          <div className="flex flex-col gap-2 pt-2 border-t border-neutral-100">
            <Button variant="outline" asChild className="w-full">
              <Link href={`/${locale}/login`}>{t('signIn')}</Link>
            </Button>
            <Button asChild className="w-full">
              <Link href={`/${locale}/register`}>{t('signUp')}</Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
