'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  LayoutDashboard,
  Building2,
  Package,
  Leaf,
  Recycle,
  Bell,
  BarChart3,
  BookOpen,
  Camera,
  MessageSquare,
  Settings,
  CreditCard,
  Users,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SubscriptionTier, UserRole } from '@/db/schema'
import { TIER_FEATURES } from '@/db/schema'

type NavItem = {
  key: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  requiresTier?: SubscriptionTier
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'kumbung', href: '/kumbung', icon: Building2 },
  { key: 'batches', href: '/batches', icon: Package },
  { key: 'harvest', href: '/harvest', icon: Leaf },
  { key: 'waste', href: '/waste', icon: Recycle },
  { key: 'alerts', href: '/alerts', icon: Bell },
  { key: 'reports', href: '/reports', icon: BarChart3, requiresTier: 'smart' },
  { key: 'guide', href: '/guide', icon: BookOpen },
  { key: 'camera', href: '/camera', icon: Camera, requiresTier: 'pro' },
  { key: 'chatbot', href: '/chatbot', icon: MessageSquare, requiresTier: 'smart' },
]

const BOTTOM_NAV_ITEMS: NavItem[] = [
  { key: 'admin', href: '/admin', icon: ShieldCheck },
  { key: 'billing', href: '/billing', icon: CreditCard },
  { key: 'settings', href: '/settings', icon: Settings },
]

const MANAGER_ROLES: UserRole[] = ['admin', 'group_manager']

type SidebarProps = {
  locale: string
  tier: SubscriptionTier
  role: UserRole
}

export function Sidebar({ locale, tier, role }: SidebarProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const [collapsed, setCollapsed] = React.useState(false)

  function isActive(href: string) {
    const localePath = `/${locale}${href}`
    return pathname === localePath || pathname.startsWith(`${localePath}/`)
  }

  function isTierLocked(requiresTier?: SubscriptionTier): boolean {
    if (!requiresTier) return false
    const tierOrder: SubscriptionTier[] = ['starter', 'smart', 'pro']
    return tierOrder.indexOf(tier) < tierOrder.indexOf(requiresTier)
  }

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col h-screen sticky top-0 bg-white border-r border-neutral-200 transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-3 px-4 py-5 border-b border-neutral-100', collapsed && 'justify-center px-0')}>
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
          <span className="text-white font-bold text-sm">M</span>
        </div>
        {!collapsed && (
          <span className="font-bold text-brand-900 text-lg tracking-tight">MycoSync</span>
        )}
      </div>

      {/* Main nav */}
      <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const locked = isTierLocked(item.requiresTier)
          const active = isActive(item.href)
          const Icon = item.icon

          if (locked) {
            return (
              <div
                key={item.key}
                title={!collapsed ? undefined : t(item.key as keyof typeof t)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-neutral-400 cursor-not-allowed select-none',
                  collapsed && 'justify-center px-0'
                )}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && (
                  <span className="flex-1">{t(item.key as keyof typeof t)}</span>
                )}
                {!collapsed && <Lock className="h-3 w-3" />}
              </div>
            )
          }

          return (
            <Link
              key={item.key}
              href={`/${locale}${item.href}`}
              title={collapsed ? t(item.key as keyof typeof t) : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                collapsed && 'justify-center px-0',
                active
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span>{t(item.key as keyof typeof t)}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom nav */}
      <div className="px-2 py-4 border-t border-neutral-100 space-y-0.5">
        {BOTTOM_NAV_ITEMS.filter(
          (item) => item.key !== 'admin' || MANAGER_ROLES.includes(role)
        ).map((item) => {
          const active = isActive(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.key}
              href={`/${locale}${item.href}`}
              title={collapsed ? t(item.key as keyof typeof t) : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                collapsed && 'justify-center px-0',
                active
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              )}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span>{t(item.key as keyof typeof t)}</span>}
            </Link>
          )
        })}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center h-10 border-t border-neutral-100 text-neutral-400 hover:text-neutral-600 transition-colors"
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>
    </aside>
  )
}
