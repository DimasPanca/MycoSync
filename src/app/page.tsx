import { redirect } from 'next/navigation'

// Root "/" redirects; actual redirect logic is handled in proxy.ts
// This catches any edge cases where proxy.ts locale redirect hasn't fired
export default function RootPage() {
  redirect('/en')
}
