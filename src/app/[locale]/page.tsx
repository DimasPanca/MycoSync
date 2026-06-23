import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'

// /{locale} → redirect to landing or dashboard (proxy.ts handles session-based redirect)
export default async function LocaleIndexPage() {
  const locale = await getLocale()
  redirect(`/${locale}/landing`)
}
