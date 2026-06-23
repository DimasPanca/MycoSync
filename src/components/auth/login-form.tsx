'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { Eye, EyeOff, Mail, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { loginAction } from '@/app/actions/auth'

type LoginFormProps = { locale: string }

export function LoginForm({ locale: _ }: LoginFormProps) {
  const t = useTranslations('auth')
  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const formData = new FormData(e.currentTarget)
    const result = await loginAction(formData)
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
      <h1 className="text-2xl font-bold text-neutral-900 mb-1">{t('login')}</h1>
      <p className="text-sm text-neutral-500 mb-8">Welcome back to MycoSync</p>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
          placeholder="••••••••"
          autoComplete="current-password"
          required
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

        <Button type="submit" className="w-full" loading={pending}>
          {pending ? t('loggingIn') : t('signIn')}
        </Button>
      </form>
    </motion.div>
  )
}
