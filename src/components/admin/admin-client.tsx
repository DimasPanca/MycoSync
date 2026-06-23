'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { Users, Building2, CreditCard, Plus, UserCheck, UserX, Pencil, Copy, Check, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/stores/toast'
import { cn, formatDate } from '@/lib/utils'
import {
  createUserAction,
  updateUserAction,
  setUserActiveAction,
  assignKumbungAction,
  unassignKumbungAction,
} from '@/app/actions/admin'
import { changePlanAction } from '@/app/actions/subscription'
import type { UserRole, SubscriptionTier } from '@/db/schema'

type UserRow = {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  createdAt: string
}
type KumbungRow = { id: string; name: string; location: string | null }
type Assignment = { kumbungId: string; userId: string }

const ROLES: UserRole[] = ['admin', 'group_manager', 'farmer', 'operator']
const TIERS: SubscriptionTier[] = ['starter', 'smart', 'pro']

type Tab = 'members' | 'assignments' | 'subscription'

export function AdminClient({
  locale,
  currentUserId,
  isAdmin,
  users,
  kumbung,
  assignments,
  currentTier,
}: {
  locale: string
  currentUserId: string
  isAdmin: boolean
  users: UserRow[]
  kumbung: KumbungRow[]
  assignments: Assignment[]
  currentTier: SubscriptionTier
}) {
  const t = useTranslations('admin')
  const [tab, setTab] = React.useState<Tab>('members')

  const TABS: { key: Tab; label: string; icon: typeof Users }[] = [
    { key: 'members', label: t('members'), icon: Users },
    { key: 'assignments', label: t('assignments'), icon: Building2 },
    { key: 'subscription', label: t('subscription'), icon: CreditCard },
  ]

  return (
    <div className="p-4 lg:p-6 space-y-5 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900">{t('title')}</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-neutral-100 rounded-lg p-1 w-fit">
        {TABS.map((tb) => (
          <button
            key={tb.key}
            onClick={() => setTab(tb.key)}
            className={cn(
              'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
              tab === tb.key ? 'bg-white text-brand-700 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
            )}
          >
            <tb.icon className="h-4 w-4" />
            {tb.label}
          </button>
        ))}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'members' && <MembersTab users={users} currentUserId={currentUserId} />}
        {tab === 'assignments' && <AssignmentsTab kumbung={kumbung} users={users} assignments={assignments} />}
        {tab === 'subscription' && <SubscriptionTab currentTier={currentTier} isAdmin={isAdmin} locale={locale} />}
      </motion.div>
    </div>
  )
}

// ─── Members ──────────────────────────────────────────────────────────────────

function MembersTab({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const t = useTranslations('admin')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const { toast } = useToast()
  const [createOpen, setCreateOpen] = React.useState(false)
  const [editUser, setEditUser] = React.useState<UserRow | null>(null)
  const [busy, setBusy] = React.useState<string | null>(null)

  async function toggleActive(u: UserRow) {
    setBusy(u.id)
    const res = await setUserActiveAction(u.id, !u.isActive)
    setBusy(null)
    if (!res.success) toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
    else router.refresh()
  }

  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-neutral-800">{t('members')}</h2>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('addMember')}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500 border-b border-neutral-100">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-neutral-50 last:border-0">
                  <td className="py-2.5 pr-4 font-medium text-neutral-800">{u.name}</td>
                  <td className="py-2.5 pr-4 text-neutral-500">{u.email}</td>
                  <td className="py-2.5 pr-4"><Badge variant="secondary">{t(`roles.${u.role}`)}</Badge></td>
                  <td className="py-2.5 pr-4">
                    <Badge variant={u.isActive ? 'success' : 'offline'}>
                      {u.isActive ? tCommon('active') : tCommon('inactive')}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" onClick={() => setEditUser(u)} aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {u.id !== currentUserId && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        loading={busy === u.id}
                        onClick={() => toggleActive(u)}
                        aria-label={u.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {u.isActive ? <UserX className="h-4 w-4 text-red-500" /> : <UserCheck className="h-4 w-4 text-emerald-500" />}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>

      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} onDone={() => router.refresh()} />
      {editUser && (
        <EditUserDialog user={editUser} open={!!editUser} onOpenChange={(v) => !v && setEditUser(null)} onDone={() => router.refresh()} />
      )}
    </Card>
  )
}

function CreateUserDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void }) {
  const t = useTranslations('admin')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  const [role, setRole] = React.useState<UserRole>('farmer')
  const [pending, setPending] = React.useState(false)
  const [tempPassword, setTempPassword] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setPending(true)
    const res = await createUserAction({
      name: fd.get('name')?.toString() ?? '',
      email: fd.get('email')?.toString() ?? '',
      role,
      password: fd.get('password')?.toString() || undefined,
    })
    setPending(false)
    if (!res.success) {
      toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
      return
    }
    onDone()
    if (res.tempPassword) {
      setTempPassword(res.tempPassword)
    } else {
      toast({ title: 'Member created', variant: 'success' })
      onOpenChange(false)
    }
  }

  function close() {
    setTempPassword(null)
    setCopied(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(v) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tempPassword ? 'Account created' : t('addMember')}</DialogTitle>
        </DialogHeader>

        {tempPassword ? (
          <div className="px-6 pb-2 space-y-3">
            <p className="text-sm text-neutral-600">{t('tempPasswordHint')}</p>
            <div className="flex items-center gap-2 bg-neutral-50 rounded-lg px-3 py-2">
              <code className="flex-1 font-mono text-sm text-neutral-800">{tempPassword}</code>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  navigator.clipboard.writeText(tempPassword)
                  setCopied(true)
                }}
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <DialogFooter className="px-0 pb-0">
              <Button onClick={close}>{tCommon('close')}</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 space-y-4">
            <Input name="name" label="Full name" placeholder="Jane Petani" required />
            <Input name="email" type="email" label="Email" placeholder="jane@farm.com" required />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-neutral-700">Role</label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => <SelectItem key={r} value={r}>{t(`roles.${r}`)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Input name="password" type="text" label="Password (optional)" placeholder={t('leaveBlankGenerate')} />
            <DialogFooter className="px-0 pb-0">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{tCommon('cancel')}</Button>
              <Button type="submit" loading={pending}>{tCommon('save')}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditUserDialog({ user, open, onOpenChange, onDone }: { user: UserRow; open: boolean; onOpenChange: (v: boolean) => void; onDone: () => void }) {
  const t = useTranslations('admin')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  const [role, setRole] = React.useState<UserRole>(user.role)
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setPending(true)
    const res = await updateUserAction({ userId: user.id, name: fd.get('name')?.toString() ?? '', role })
    setPending(false)
    if (!res.success) {
      toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
      return
    }
    toast({ title: 'Member updated', variant: 'success' })
    onDone()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t('editMember')}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="px-6 space-y-4">
          <Input name="name" label="Full name" defaultValue={user.name} required />
          <Input label="Email" defaultValue={user.email} disabled />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-neutral-700">Role</label>
            <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => <SelectItem key={r} value={r}>{t(`roles.${r}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="px-0 pb-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{tCommon('cancel')}</Button>
            <Button type="submit" loading={pending}>{tCommon('save')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Assignments ────────────────────────────────────────────────────────────

function AssignmentsTab({ kumbung, users, assignments }: { kumbung: KumbungRow[]; users: UserRow[]; assignments: Assignment[] }) {
  const t = useTranslations('admin')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const { toast } = useToast()
  const [busy, setBusy] = React.useState<string | null>(null)

  const usersById = React.useMemo(() => new Map(users.map((u) => [u.id, u])), [users])
  const byKumbung = React.useMemo(() => {
    const map = new Map<string, string[]>()
    for (const a of assignments) {
      const arr = map.get(a.kumbungId) ?? []
      arr.push(a.userId)
      map.set(a.kumbungId, arr)
    }
    return map
  }, [assignments])

  async function assign(kumbungId: string, userId: string) {
    setBusy(kumbungId + userId)
    const res = await assignKumbungAction(kumbungId, userId)
    setBusy(null)
    if (!res.success) toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
    else router.refresh()
  }

  async function unassign(kumbungId: string, userId: string) {
    setBusy(kumbungId + userId)
    const res = await unassignKumbungAction(kumbungId, userId)
    setBusy(null)
    if (!res.success) toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
    else router.refresh()
  }

  if (kumbung.length === 0) {
    return <Card><CardContent className="py-10 text-center text-sm text-neutral-400">No kumbung to assign yet.</CardContent></Card>
  }

  return (
    <div className="space-y-3">
      {kumbung.map((k) => {
        const assigned = byKumbung.get(k.id) ?? []
        const available = users.filter((u) => u.isActive && !assigned.includes(u.id))
        return (
          <Card key={k.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="font-medium text-neutral-800">{k.name}</p>
                  {k.location && <p className="text-xs text-neutral-400">{k.location}</p>}
                </div>
                {available.length > 0 && (
                  <Select onValueChange={(uid) => assign(k.id, uid)}>
                    <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder={t('assignUser')} /></SelectTrigger>
                    <SelectContent>
                      {available.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {assigned.length === 0 ? (
                  <span className="text-xs text-neutral-400">{t('noAssignees')}</span>
                ) : (
                  assigned.map((uid) => {
                    const u = usersById.get(uid)
                    return (
                      <span key={uid} className="inline-flex items-center gap-1 bg-brand-50 text-brand-700 rounded-full pl-2.5 pr-1 py-0.5 text-xs">
                        {u?.name ?? 'Unknown'}
                        <button
                          onClick={() => unassign(k.id, uid)}
                          disabled={busy === k.id + uid}
                          className="hover:bg-brand-100 rounded-full p-0.5"
                          aria-label="Remove"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// ─── Subscription ─────────────────────────────────────────────────────────────

function SubscriptionTab({ currentTier, isAdmin, locale }: { currentTier: SubscriptionTier; isAdmin: boolean; locale: string }) {
  const t = useTranslations('admin')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const { toast } = useToast()
  const [pending, setPending] = React.useState<SubscriptionTier | null>(null)

  async function setTier(tier: SubscriptionTier) {
    if (tier === currentTier) return
    setPending(tier)
    const res = await changePlanAction(tier)
    setPending(null)
    if (!res.success) {
      toast({ title: tCommon('error'), description: res.error, variant: 'destructive' })
      return
    }
    if (res.mode === 'checkout' && res.checkoutUrl) {
      window.location.href = res.checkoutUrl
      return
    }
    toast({ title: `Tier set to ${tier}`, variant: 'success' })
    router.refresh()
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div>
          <p className="text-xs text-neutral-500">{t('currentTier')}</p>
          <p className="text-xl font-bold text-neutral-900 capitalize">{currentTier}</p>
        </div>
        {isAdmin ? (
          <>
            <p className="text-sm text-neutral-600">{t('setTierHint')}</p>
            <div className="flex flex-wrap gap-2">
              {TIERS.map((tier) => (
                <Button
                  key={tier}
                  variant={tier === currentTier ? 'muted' : 'outline'}
                  size="sm"
                  disabled={tier === currentTier || pending !== null}
                  loading={pending === tier}
                  onClick={() => setTier(tier)}
                  className="capitalize"
                >
                  {tier}
                </Button>
              ))}
            </div>
            <Button asChild variant="link" className="px-0">
              <Link href={`/${locale}/billing`}>{t('fullBilling')} →</Link>
            </Button>
          </>
        ) : (
          <p className="text-sm text-neutral-500">{t('adminOnlyTier')}</p>
        )}
      </CardContent>
    </Card>
  )
}
