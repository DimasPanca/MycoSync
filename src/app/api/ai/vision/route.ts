import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/session'
import { db } from '@/db'
import { subscriptions, TIER_FEATURES } from '@/db/schema'
import type { CVResult } from '@/db/schema'
import { BAGLOG_CLASSES, BAGLOG_CLASS_KEYS, type BaglogClass } from '@/lib/vision-classes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MODEL_VERSION = 'mock-baglog-classifier-v0.1'
const MAX_BYTES = 8 * 1024 * 1024 // 8 MB

/**
 * POST /api/ai/vision  (multipart/form-data, field: "image")
 *
 * Computer-vision baglog analysis — PLACEHOLDER.
 * Gated to the Pro tier (hasComputerVision). Validates and accepts the upload,
 * then returns a mock classification in the exact `CVResult` shape the real
 * TFLite edge model will produce. To go live, replace `runMockInference` with a
 * call to the inference service; nothing else in the app needs to change.
 *
 * Response: { result: CVResult, topClass: BaglogClass }
 */
export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Tier gate — computer vision is Pro-only
  const [sub] = await db
    .select({ tier: subscriptions.tier })
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, session.organizationId))
    .limit(1)

  const tier = sub?.tier ?? 'starter'
  if (!TIER_FEATURES[tier].hasComputerVision) {
    return NextResponse.json(
      { error: 'locked', message: 'Computer vision requires the Pro plan.' },
      { status: 403 }
    )
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 })
  }

  const image = form.get('image')
  if (!(image instanceof File)) {
    return NextResponse.json({ error: 'image file is required' }, { status: 400 })
  }
  if (!image.type.startsWith('image/')) {
    return NextResponse.json({ error: 'Uploaded file must be an image' }, { status: 400 })
  }
  if (image.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Image exceeds 8 MB limit' }, { status: 413 })
  }

  // Read bytes so the shape matches the real pipeline (TFLite would consume these).
  const bytes = new Uint8Array(await image.arrayBuffer())

  // Simulate inference latency
  await new Promise((r) => setTimeout(r, 900))

  const { result, topClass } = runMockInference(bytes)

  return NextResponse.json({ result, topClass })
}

/**
 * Deterministic-ish mock: derives a class from the image bytes so the same
 * image yields the same result, biased toward healthy outcomes. Replace this
 * function with the real model call.
 */
function runMockInference(bytes: Uint8Array): { result: CVResult; topClass: BaglogClass } {
  // Cheap rolling checksum over the bytes for repeatable pseudo-randomness.
  let sum = 0
  const step = Math.max(1, Math.floor(bytes.length / 4096))
  for (let i = 0; i < bytes.length; i += step) sum = (sum + bytes[i]) % 100003

  // Weighted distribution: ~60% healthy/colonizing, ~40% issues.
  const roll = sum % 100
  let topClass: BaglogClass
  if (roll < 42) topClass = 'healthy'
  else if (roll < 60) topClass = 'not_colonized'
  else if (roll < 78) topClass = 'green_contamination'
  else if (roll < 90) topClass = 'black_contamination'
  else topClass = 'wet_rot'

  const topConfidence = 0.72 + ((sum % 23) / 100) // 0.72–0.94
  const info = BAGLOG_CLASSES[topClass]

  // Build a full softmax-style detection list (top class + diminishing others).
  const others = BAGLOG_CLASS_KEYS.filter((k) => k !== topClass)
  let remaining = 1 - topConfidence
  const detections = [
    { label: topClass, confidence: round(topConfidence) },
    ...others.map((k, i) => {
      const share = i === others.length - 1 ? remaining : remaining * (0.5 + (sum % 7) / 20)
      remaining -= share
      return { label: k, confidence: round(Math.max(0.01, share)) }
    }),
  ].sort((a, b) => b.confidence - a.confidence)

  const result: CVResult = {
    modelVersion: MODEL_VERSION,
    analyzedAt: new Date().toISOString(),
    detections,
    overallConfidence: round(topConfidence),
    recommendation: info.recommendation.en,
    anomalyDetected: !info.healthy,
  }

  return { result, topClass }
}

function round(n: number): number {
  return Math.round(n * 100) / 100
}
