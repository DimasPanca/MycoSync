// ─────────────────────────────────────────────────────────────────────────────
// Baglog Computer-Vision class taxonomy (client-safe)
//
// Shared between the mock inference endpoint and the Camera AI UI so both agree
// on labels, colours, and recommendations. When the real TFLite model is wired
// in, it must emit one of these `BaglogClass` keys — the rest of the app stays
// unchanged.
// ─────────────────────────────────────────────────────────────────────────────

export type BaglogClass =
  | 'healthy'
  | 'not_colonized'
  | 'green_contamination'
  | 'black_contamination'
  | 'wet_rot'

export type BaglogClassInfo = {
  key: BaglogClass
  label: { en: string; id: string }
  healthy: boolean
  /** Tailwind tone used for badges/rings. */
  tone: 'success' | 'warning' | 'destructive' | 'info'
  recommendation: { en: string; id: string }
}

export const BAGLOG_CLASSES: Record<BaglogClass, BaglogClassInfo> = {
  healthy: {
    key: 'healthy',
    label: { en: 'Healthy', id: 'Sehat' },
    healthy: true,
    tone: 'success',
    recommendation: {
      en: 'Colonization looks healthy. Maintain current conditions and continue monitoring.',
      id: 'Kolonisasi terlihat sehat. Pertahankan kondisi saat ini dan terus pantau.',
    },
  },
  not_colonized: {
    key: 'not_colonized',
    label: { en: 'Not Yet Colonized', id: 'Belum Terkolonisasi' },
    healthy: true,
    tone: 'info',
    recommendation: {
      en: 'Mycelium has not fully colonized. Keep incubation at 22–28°C and check again in a few days.',
      id: 'Miselium belum terkolonisasi penuh. Jaga inkubasi 22–28°C dan periksa lagi beberapa hari.',
    },
  },
  green_contamination: {
    key: 'green_contamination',
    label: { en: 'Green Mold Contamination', id: 'Kontaminasi Hijau' },
    healthy: false,
    tone: 'destructive',
    recommendation: {
      en: 'Trichoderma (green mold) detected. Isolate and remove the baglog immediately, disinfect the area, and review sterilization.',
      id: 'Terdeteksi jamur hijau (Trichoderma). Segera isolasi dan buang baglog, disinfeksi area, dan tinjau proses sterilisasi.',
    },
  },
  black_contamination: {
    key: 'black_contamination',
    label: { en: 'Black Mold Contamination', id: 'Kontaminasi Hitam' },
    healthy: false,
    tone: 'destructive',
    recommendation: {
      en: 'Black mold detected. Remove and dispose of the baglog, lower humidity slightly, and improve air circulation.',
      id: 'Terdeteksi jamur hitam. Buang baglog, turunkan kelembapan sedikit, dan tingkatkan sirkulasi udara.',
    },
  },
  wet_rot: {
    key: 'wet_rot',
    label: { en: 'Wet Rot', id: 'Busuk Basah' },
    healthy: false,
    tone: 'warning',
    recommendation: {
      en: 'Bacterial wet rot detected. Reduce watering/fogging, increase ventilation, and check for waterlogged substrate.',
      id: 'Terdeteksi busuk basah (bakteri). Kurangi penyiraman/pengabutan, tingkatkan ventilasi, dan periksa substrat yang tergenang.',
    },
  },
}

export const BAGLOG_CLASS_KEYS = Object.keys(BAGLOG_CLASSES) as BaglogClass[]

export function classLabel(key: BaglogClass, locale: string): string {
  const info = BAGLOG_CLASSES[key]
  return locale === 'id' ? info.label.id : info.label.en
}

export function classRecommendation(key: BaglogClass, locale: string): string {
  const info = BAGLOG_CLASSES[key]
  return locale === 'id' ? info.recommendation.id : info.recommendation.en
}
