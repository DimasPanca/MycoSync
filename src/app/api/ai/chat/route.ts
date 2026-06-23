import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/session'
import { db } from '@/db'
import { subscriptions, TIER_FEATURES } from '@/db/schema'
import { buildFarmContext, buildSystemPrompt } from '@/lib/chatbot-context'
import { generateChatReply, type ChatMessage } from '@/lib/gemini'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_HISTORY = 12
const MAX_LEN = 2000

/**
 * POST /api/ai/chat
 *
 * Context-aware cultivation assistant. Gated to Smart/Pro tiers (hasChatbot).
 * Body: { messages: { role: 'user'|'assistant', content: string }[], locale?: 'en'|'id' }
 */
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Tier gate
  const [sub] = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, session.organizationId))
    .limit(1)

  const tier = sub?.tier ?? 'starter'
  if (!TIER_FEATURES[tier].hasChatbot) {
    return NextResponse.json(
      { error: 'locked', message: 'The AI assistant requires the Smart or Pro plan.' },
      { status: 403 }
    )
  }

  let body: { messages?: unknown; locale?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: 'messages is required' }, { status: 400 })
  }

  // Sanitize + clamp history
  const history: ChatMessage[] = (body.messages as ChatMessage[])
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_LEN) }))

  if (history.length === 0 || history[history.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'Last message must be from the user' }, { status: 400 })
  }

  const locale = body.locale === 'id' ? 'id' : 'en'
  const farmContext = await buildFarmContext(session.organizationId)
  const systemPrompt = buildSystemPrompt(farmContext, locale)

  const result = await generateChatReply(systemPrompt, history)

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 })
  }

  return NextResponse.json({ reply: result.text })
}
