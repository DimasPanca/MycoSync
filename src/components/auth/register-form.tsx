'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { Eye, EyeOff, Mail, Lock, User, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { registerAction } from '@/app/actions/auth'

type RegisterFormProps = { locale: string }

export function RegisterForm({ locale: _ }: RegisterFormProps) {
  const t = useTranslations('auth')
  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const formData = new FormData(e.currentTarget)

    const password = formData.get('password')?.toString()
    const confirmPassword = formData.get('confirmPassword')?.toString()
    if (password !== confirmPassword) {
      setError(t('errors.passwordMismatch'))
      setPending(false)
      return
    }

    const result = await registerAction(formData)
    if (result && !result.success) {
      setError(result.error)
      setPending(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className="text-2xl font-bold text-neutral-900 mb-1">{t('register')}</h1>
      <p className="text-sm text-neutral-500 mb-6">{t('trial')}</p>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          name="organizationName"
          type="text"
          label={t('organizationName')}
          placeholder="Kebun Jamur Makmur"
          required
          leftIcon={<Building2 className="h-4 w-4" />}
        />

        <Input
          name="name"
          type="text"
          label={t('name')}
          placeholder="John Doe"
          autoComplete="name"
          required
          leftIcon={<User className="h-4 w-4" />}
        />

        <Input
          name="email"
          type="email"
          label={t('email')}
          placeholder="you@example.com"
          autoComplete="email"
          required
          leftIcon={<Mail className="h-4 w-4" />}
        />

        <Input
          name="password"
          type={showPassword ? 'text' : 'password'}
          label={t('password')}
          placeholder="Min. 8 characters"
          autoComplete="new-password"
          required
          minLength={8}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-neutral-400 hover:text-neutral-600"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Input
          name="confirmPassword"
          type={showPassword ? 'text' : 'password'}
          label={t('confirmPassword')}
          placeholder="Repeat password"
          autoComplete="new-password"
          required
          leftIcon={<Lock className="h-4 w-4" />}
        />

        <Button type="submit" className="w-full mt-2" loading={pending}>
          {pending ? t('registering') : t('signUp')}
        </Button>
      </form>
    </motion.div>
  )
}
