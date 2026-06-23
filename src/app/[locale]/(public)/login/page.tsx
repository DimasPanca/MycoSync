import type { Metadata } from 'next'
import Link from 'next/link'
import { getLocale } from 'next-intl/server'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = { title: 'Log In' }

export default async function LoginPage() {
  const locale = await getLocale()

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-sm">
          {/* Logo */}
          <Link href={`/${locale}/landing`} className="flex items-center gap-2 mb-10">
            <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <span className="text-white font-bold text-sm">M</span>
            </div>
            <span className="font-bold text-brand-900 text-xl">MycoSync</span>
          </Link>

          <LoginForm locale={locale} />

          <p className="mt-6 text-center text-sm text-neutral-500">
            Don&apos;t have an account?{' '}
            <Link href={`/${locale}/register`} className="font-medium text-brand-600 hover:text-brand-700">
              Sign up free
            </Link>
          </p>
        </div>
      </div>

      {/* Right: Visual */}
      <div className="hidden lg:flex flex-col items-center justify-center bg-brand-900 px-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-brand-700 opacity-30 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-brand-800 opacity-20 blur-3xl" />
        <div className="relative z-10 text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-brand-500 flex items-center justify-center mx-auto mb-6">
            <span className="text-white font-bold text-3xl">M</span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">
            Smart Oyster Mushroom Cultivation
          </h2>
          <p className="text-brand-200 leading-relaxed">
            Monitor your kumbung in real-time, automate climate control, and
            track every batch from inoculation to harvest.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 text-left">
            {[
              { label: 'Real-time sensors', icon: '📡' },
              { label: 'Smart automation', icon: '⚡' },
              { label: 'AI insights', icon: '🧠' },
              { label: 'Harvest tracking', icon: '🌱' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2 bg-brand-800/50 rounded-xl p-3">
                <span>{item.icon}</span>
                <span className="text-sm text-brand-100">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
