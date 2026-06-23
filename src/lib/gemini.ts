import 'server-only'

// ─────────────────────────────────────────────────────────────────────────────
// Google Gemini client (REST, no SDK)
//
// Calls the Generative Language API directly so we stay dependency-free and
// edge/serverless friendly. Model and key come from the environment.
// ─────────────────────────────────────────────────────────────────────────────

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const GEMINI_ENDPOINT = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`

export type ChatRole = 'user' | 'assistant'

export type ChatMessage = {
  role: ChatRole
  content: string
}

type GeminiContent = {
  role: 'user' | 'model'
  parts: { text: string }[]
}

export type GeminiResult =
  | { ok: true; text: string }
  | { ok: false; error: string }

/**
 * Send a conversation to Gemini with a system instruction and return the reply.
 * History is mapped to Gemini's user/model role convention.
 */
export async function generateChatReply(
  systemInstruction: string,
  history: ChatMessage[]
): Promise<GeminiResult> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return { ok: false, error: 'AI service is not configured.' }
  }

  const contents: GeminiContent[] = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  try {
    const res = await fetch(`${GEMINI_ENDPOINT(GEMINI_MODEL)}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.6,
          topP: 0.9,
          maxOutputTokens: 800,
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        ],
      }),
      // Don't cache AI responses
      cache: 'no-store',
    })

    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      return {
        ok: false,
        error: `AI request failed (${res.status}). ${detail.slice(0, 200)}`,
      }
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
      promptFeedback?: { blockReason?: string }
    }

    if (data.promptFeedback?.blockReason) {
      return { ok: false, error: 'The request was blocked by the safety filter.' }
    }

    const text = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim()

    if (!text) {
      return { ok: false, error: 'The AI returned an empty response.' }
    }

    return { ok: true, text }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown AI error.',
    }
  }
}
