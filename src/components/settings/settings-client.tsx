'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { User, Lock, Bell, Globe } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/stores/toast'
import { cn } from '@/lib/utils'
import {
  updateProfileAction,
  changePasswordAction,
  updateNotificationPrefsAction,
  updateLocalePreferenceAction,
} from '@/app/actions/settings'
import type { NotificationPrefs } from '@/db/schema'

type Tab = 'profile' | 'security' | 'notifications' | 'language'

export function SettingsClient({
  locale,
  profile,
  notificationPrefs,
}: {
  locale: string
  profile: { name: string; email: string; phone: string }
  notificationPrefs: NotificationPrefs
}) {
  const t = useTranslations('settings')
  const [tab, setTab] = React.useState<Tab>('profile')

  const TABS: { key: Tab; label: string; icon: typeof User }[] = [
    { key: 'profile', label: t('profile'), icon: User },
    { key: 'security', label: t('security'), icon: Lock },
    { key: 'notifications', label: t('notifications'), icon: Bell },
    { key: 'language', label: t('language'), icon: Globe },
  ]

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>

      <div className="flex gap-1 bg-neutral-100 rounded-lg p-1 w-fit overflow-x-auto">
        {TABS.map((tb) => (
          <button
            key={tb.key}
            onClick={() => setTab(tb.key)}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap',
              tab === tb.key ? 'bg-white text-brand-700 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
            )}
          >
            <tb.icon className="h-4 w-4" />
            {tb.label}
          </button>
        ))}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'profile' && <ProfileTab profile={profile} />}
        {tab === 'security' && <SecurityTab />}
        {tab === 'notifications' && <NotificationsTab prefs={notificationPrefs} />}
        {tab === 'language' && <LanguageTab locale={locale} />}
      </motion.div>
    </div>
  )
}

function ProfileTab({ profile }: { profile: { name: string; email: string; phone: string } }) {
  const t = useTranslations('settings')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setPending(true)
    const res = await updateProfileAction({ name: fd.get('name')?.toString() ?? '', phone: fd.get('phone')?.toString() })
    setPending(false)
    if (!res.success) toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
    else toast({ title: 'Profile updated', variant: 'success' })
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input name="name" label="Full name" defaultValue={profile.name} required />
          <Input label="Email" defaultValue={profile.email} disabled />
          <Input name="phone" label="Phone" defaultValue={profile.phone} placeholder="+62..." />
          <Button type="submit" loading={pending}>{t('updateProfile')}</Button>
        </form>
      </CardContent>
    </Card>
  )
}

function SecurityTab() {
  const t = useTranslations('settings')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  const [pending, setPending] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const newPassword = fd.get('newPassword')?.toString() ?? ''
    const confirm = fd.get('confirm')?.toString() ?? ''
    if (newPassword !== confirm) {
      toast({ title: tCommon('error'), description: 'Passwords do not match', variant: 'destructive' })
      return
    }
    setPending(true)
    const res = await changePasswordAction({
      currentPassword: fd.get('currentPassword')?.toString() ?? '',
      newPassword,
    })
    setPending(false)
    if (!res.success) {
      toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
      return
    }
    toast({ title: 'Password changed', variant: 'success' })
    formRef.current?.reset()
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          <Input name="currentPassword" type="password" label={t('currentPassword')} required />
          <Input name="newPassword" type="password" label={t('newPassword')} required />
          <Input name="confirm" type="password" label={t('confirmNewPassword')} required />
          <Button type="submit" loading={pending}>{t('changePassword')}</Button>
        </form>
      </CardContent>
    </Card>
  )
}

function NotificationsTab({ prefs }: { prefs: NotificationPrefs }) {
  const t = useTranslations('settings')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  const [state, setState] = React.useState<NotificationPrefs>(prefs)
  const [pending, setPending] = React.useState(false)

  const ROWS: { key: keyof NotificationPrefs; label: string; desc: string }[] = [
    { key: 'emailAlerts', label: t('notif.emailAlerts'), desc: t('notif.emailAlertsDesc') },
    { key: 'criticalOnly', label: t('notif.criticalOnly'), desc: t('notif.criticalOnlyDesc') },
    { key: 'harvestReminders', label: t('notif.harvestReminders'), desc: t('notif.harvestRemindersDesc') },
    { key: 'weeklyReport', label: t('notif.weeklyReport'), desc: t('notif.weeklyReportDesc') },
  ]

  async function save() {
    setPending(true)
    const res = await updateNotificationPrefsAction(state)
    setPending(false)
    if (!res.success) toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
    else toast({ title: 'Preferences saved', variant: 'success' })
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-1">
        {ROWS.map((row) => (
          <div key={row.key} className="flex items-center justify-between py-3 border-b border-neutral-50 last:border-0">
            <div className="pr-4">
              <p className="text-sm font-medium text-neutral-800">{row.label}</p>
              <p className="text-xs text-neutral-500">{row.desc}</p>
            </div>
            <Switch
              checked={state[row.key]}
              onCheckedChange={(v) => setState((s) => ({ ...s, [row.key]: v }))}
            />
          </div>
        ))}
        <div className="pt-4">
          <Button onClick={save} loading={pending}>{tCommon('save')}</Button>
        </div>
      </CardContent>
    </Card>
  )
}

function LanguageTab({ locale }: { locale: string }) {
  const t = useTranslations('settings')
  const { toast } = useToast()
  const [pending, setPending] = React.useState<string | null>(null)

  const LANGS = [
    { code: 'en', label: t('languages.en') },
    { code: 'id', label: t('languages.id') },
  ]

  async function choose(code: string) {
    setPending(code)
    // Persist preference, then navigate to the locale-prefixed path
    await updateLocalePreferenceAction(code)
    const path = window.location.pathname.replace(/^\/(en|id)/, '')
    window.location.href = `/${code}${path}`
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <p className="text-sm text-neutral-600">{t('selectLanguage')}</p>
        <div className="flex flex-col gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => choose(l.code)}
              disabled={pending !== null}
              className={cn(
                'flex items-center justify-between px-4 py-3 rounded-lg border text-sm transition-colors',
                locale === l.code ? 'border-brand-400 bg-brand-50 text-brand-700 font-medium' : 'border-neutral-200 hover:border-brand-300'
              )}
            >
              <span>{l.label}</span>
              {locale === l.code && <span className="text-xs text-brand-600">●</span>}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
