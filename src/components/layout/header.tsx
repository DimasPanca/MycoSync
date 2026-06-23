'use client'

import * as React from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Bell, Globe, LogOut, User, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { logoutAction } from '@/app/actions/auth'
import { getInitials } from '@/lib/utils'

type HeaderProps = {
  locale: string
  userName: string
  orgName: string
  openAlertCount?: number
}

const LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'id', label: 'Bahasa Indonesia' },
]

export function Header({ locale, userName, orgName, openAlertCount = 0 }: HeaderProps) {
  const t = useTranslations('nav')
  const tSettings = useTranslations('settings')
  const initials = getInitials(userName)

  function switchLocale(newLocale: string) {
    const currentPath = window.location.pathname
    const pathWithoutLocale = currentPath.replace(/^\/(en|id)/, '')
    window.location.href = `/${newLocale}${pathWithoutLocale}`
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-neutral-200 bg-white/95 backdrop-blur-sm px-4 lg:px-6">
      {/* Org name - visible on desktop */}
      <div className="hidden lg:block flex-1">
        <p className="text-sm text-neutral-500">{orgName}</p>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Alerts bell */}
        <Link href={`/${locale}/alerts`}>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {openAlertCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {openAlertCount > 9 ? '9+' : openAlertCount}
              </span>
            )}
          </Button>
        </Link>

        {/* Language switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <Globe className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{tSettings('selectLanguage')}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {LOCALES.map((l) => (
              <DropdownMenuItem
                key={l.code}
                onClick={() => switchLocale(l.code)}
                className={locale === l.code ? 'text-brand-600 font-medium' : ''}
              >
                {l.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 pl-2 pr-3">
              <div className="h-7 w-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">
                {initials}
              </div>
              <span className="hidden sm:inline text-sm">{userName.split(' ')[0]}</span>
              <ChevronDown className="h-3 w-3 text-neutral-400" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>
              <p className="font-medium">{userName}</p>
              <p className="text-xs text-neutral-500 font-normal">{orgName}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/${locale}/settings`}>
                <User className="mr-2 h-4 w-4" />
                {t('profile')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form action={logoutAction}>
                <button type="submit" className="flex w-full items-center text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  {t('logout')}
                </button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
