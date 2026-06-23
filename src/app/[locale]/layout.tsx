import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { routing } from '@/i18n/routing'
import '../globals.css'

const geist = Geist({
  variable: '--font-geist',
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'MycoSync — Smart Oyster Mushroom Cultivation',
    template: '%s | MycoSync',
  },
  description:
    'Monitor, automate, and optimize your oyster mushroom kumbung with real-time IoT sensors and AI insights.',
  keywords: ['mushroom cultivation', 'oyster mushroom', 'IoT', 'smart farming', 'jamur tiram'],
  authors: [{ name: 'MycoSync' }],
  openGraph: {
    type: 'website',
    siteName: 'MycoSync',
    title: 'MycoSync — Smart Oyster Mushroom Cultivation',
    description: 'Monitor and optimize your oyster mushroom farm with IoT sensors and AI.',
  },
  robots: { index: true, follow: true },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
}

export const viewport: Viewport = {
  themeColor: '#508D4E',
  width: 'device-width',
  initialScale: 1,
}

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params

  if (!routing.locales.includes(locale as 'en' | 'id')) {
    notFound()
  }

  const messages = await getMessages()

  return (
    <html
      lang={locale}
      className={`${geist.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background text-foreground antialiased">
        <NextIntlClientProvider messages={messages} locale={locale}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
