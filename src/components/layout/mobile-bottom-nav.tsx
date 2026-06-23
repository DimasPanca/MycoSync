'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  LayoutDashboard,
  Building2,
  Package,
  Bell,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type MobileBottomNavProps = {
  locale: string
}

const MOBILE_NAV_ITEMS = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'kumbung', href: '/kumbung', icon: Building2 },
  { key: 'batches', href: '/batches', icon: Package },
  { key: 'alerts', href: '/alerts', icon: Bell },
  { key: 'settings', href: '/settings', icon: Settings },
]

export function MobileBottomNav({ locale }: MobileBottomNavProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()

  function isActive(href: string) {
    const localePath = `/${locale}${href}`
    return pathname === localePath || pathname.startsWith(`${localePath}/`)
  }

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center bg-white border-t border-neutral-200 h-16 safe-area-pb">
      {MOBILE_NAV_ITEMS.map((item) => {
        const active = isActive(item.href)
        const Icon = item.icon
        return (
          <Link
            key={item.key}
            href={`/${locale}${item.href}`}
            className={cn(
              'flex flex-1 flex-col items-center justify-center gap-1 py-2 transition-colors',
              active ? 'text-brand-600' : 'text-neutral-500'
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">
              {t(item.key as keyof typeof t)}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
