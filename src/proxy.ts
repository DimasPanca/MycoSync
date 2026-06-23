import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'
import { jwtVerify } from 'jose'
import { routing } from './i18n/routing'

const intlProxy = createIntlMiddleware(routing)

const SESSION_COOKIE = 'mycosync_session'
const LOCALES = routing.locales
const DEFAULT_LOCALE = routing.defaultLocale

// Paths that require authentication (after stripping locale prefix)
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/kumbung',
  '/batches',
  '/harvest',
  '/waste',
  '/alerts',
  '/reports',
  '/camera',
  '/chatbot',
  '/settings',
  '/billing',
  '/organization',
]

// Auth-only paths: redirect to dashboard if already logged in
const AUTH_PATHS = ['/login', '/register']

function getLocaleFromPathname(pathname: string): string {
  for (const locale of LOCALES) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) {
      return locale
    }
  }
  return DEFAULT_LOCALE
}

function stripLocale(pathname: string, locale: string): string {
  if (pathname === `/${locale}`) return '/'
  if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1)
  return pathname
}

async function verifyToken(token: string): Promise<boolean> {
  const secret = process.env.SESSION_SECRET
  if (!secret) return false
  try {
    await jwtVerify(token, new TextEncoder().encode(secret))
    return true
  } catch {
    return false
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip proxy for internal Next.js paths and static files
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.match(/\.(ico|png|jpg|jpeg|svg|css|js|woff|woff2|ttf)$/)
  ) {
    return NextResponse.next()
  }

  const locale = getLocaleFromPathname(pathname)
  const pathWithoutLocale = stripLocale(pathname, locale)

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) =>
      pathWithoutLocale === prefix || pathWithoutLocale.startsWith(`${prefix}/`)
  )
  const isAuthPage = AUTH_PATHS.some(
    (p) => pathWithoutLocale === p
  )

  const token = request.cookies.get(SESSION_COOKIE)?.value
  const hasValidSession = token ? await verifyToken(token) : false

  // Redirect authenticated users away from auth pages
  if (isAuthPage && hasValidSession) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url))
  }

  // Redirect unauthenticated users away from protected pages
  if (isProtected && !hasValidSession) {
    const loginUrl = new URL(`/${locale}/login`, request.url)
    loginUrl.searchParams.set('from', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Handle root redirect to dashboard or landing
  if (pathWithoutLocale === '/' || pathname === `/${locale}`) {
    if (hasValidSession) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url))
    }
  }

  // Let next-intl handle locale routing for all other cases
  return intlProxy(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
