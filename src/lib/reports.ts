import 'server-only'
import { db } from '@/db'
import { harvestLogs, wasteRecords, batches, users } from '@/db/schema'
import { and, eq, gte, lt, isNull, sql } from 'drizzle-orm'
import { estimateRevenue } from './waste-economics'

// Rule-based cost model for ROI (IDR). Replace with tracked costs when available.
const COST_PER_BAGLOG = 2500 // substrate + spawn + labor per baglog
const OPERATIONAL_COST_PER_KG = 1500 // utilities/labor attributed per kg harvested

export type MemberReportRow = {
  userId: string
  name: string
  role: string
  harvestCount: number
  totalWeightKg: number
  revenue: number
}

export type TrendPoint = {
  month: string // 'YYYY-MM'
  label: string // 'Jan'
  completed: number
  failed: number
  harvestKg: number
  revenue: number
}

export type RoiSummary = {
  revenue: number
  cost: number
  profit: number
  roiPercent: number
  baglogCost: number
  operationalCost: number
}

export type ReportData = {
  month: string // 'YYYY-MM'
  monthLabel: string
  members: MemberReportRow[]
  roi: RoiSummary
  trend: TrendPoint[]
  summary: {
    totalHarvestKg: number
    totalRevenue: number
    wasteRevenue: number
    batchesCompleted: number
    batchesFailed: number
    successRate: number
  }
}

function monthBounds(monthStr: string): { start: Date; end: Date } {
  const [y, m] = monthStr.split('-').map(Number)
  const start = new Date(Date.UTC(y, m - 1, 1))
  const end = new Date(Date.UTC(y, m, 1))
  return { start, end }
}

function currentMonthStr(): string {
  const now = new Date()
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export async function getReportData(orgId: string, monthStr?: string): Promise<ReportData> {
  const month = monthStr && /^\d{4}-\d{2}$/.test(monthStr) ? monthStr : currentMonthStr()
  const { start, end } = monthBounds(month)

  // 6-month trailing window for the trend chart
  const trendStart = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 6, 1))

  const [harvestRows, wasteRows, monthBatches, trendHarvest, trendBatches, memberUsers] =
    await Promise.all([
      // Harvest in selected month, joined to operator
      db
        .select({
          weightKg: harvestLogs.weightKg,
          pricePerKg: harvestLogs.pricePerKg,
          harvestedBy: harvestLogs.harvestedBy,
        })
        .from(harvestLogs)
        .where(
          and(
            eq(harvestLogs.organizationId, orgId),
            gte(harvestLogs.harvestedAt, start),
            lt(harvestLogs.harvestedAt, end)
          )
        ),
      // Waste in selected month
      db
        .select({ route: wasteRecords.route, weightKg: wasteRecords.weightKg })
        .from(wasteRecords)
        .where(
          and(
            eq(wasteRecords.organizationId, orgId),
            gte(wasteRecords.disposedAt, start),
            lt(wasteRecords.disposedAt, end)
          )
        ),
      // Batches started in selected month (for baglog cost) + outcomes
      db
        .select({ baglogCount: batches.baglogCount, currentStage: batches.currentStage })
        .from(batches)
        .where(
          and(
            eq(batches.organizationId, orgId),
            isNull(batches.deletedAt),
            gte(batches.startedAt, start),
            lt(batches.startedAt, end)
          )
        ),
      // 6-month harvest trend
      db
        .select({
          bucket: sql<string>`to_char(date_trunc('month', ${harvestLogs.harvestedAt}), 'YYYY-MM')`,
          weightKg: harvestLogs.weightKg,
          pricePerKg: harvestLogs.pricePerKg,
        })
        .from(harvestLogs)
        .where(and(eq(harvestLogs.organizationId, orgId), gte(harvestLogs.harvestedAt, trendStart))),
      // 6-month batch outcomes (by completion/fail month)
      db
        .select({
          startedAt: batches.startedAt,
          completedAt: batches.completedAt,
          currentStage: batches.currentStage,
        })
        .from(batches)
        .where(and(eq(batches.organizationId, orgId), isNull(batches.deletedAt), gte(batches.startedAt, trendStart))),
      // Org members for name mapping
      db
        .select({ id: users.id, name: users.name, role: users.role })
        .from(users)
        .where(and(eq(users.organizationId, orgId), isNull(users.deletedAt))),
    ])

  const userMap = new Map(memberUsers.map((u) => [u.id, u]))

  // ── Per-member breakdown ──
  const memberAgg = new Map<string, MemberReportRow>()
  let totalHarvestKg = 0
  let harvestRevenue = 0
  for (const h of harvestRows) {
    const w = Number(h.weightKg)
    const price = h.pricePerKg ? Number(h.pricePerKg) : 0
    const rev = w * price
    totalHarvestKg += w
    harvestRevenue += rev

    const uid = h.harvestedBy ?? 'unassigned'
    const existing = memberAgg.get(uid)
    if (existing) {
      existing.harvestCount += 1
      existing.totalWeightKg += w
      existing.revenue += rev
    } else {
      const u = h.harvestedBy ? userMap.get(h.harvestedBy) : undefined
      memberAgg.set(uid, {
        userId: uid,
        name: u?.name ?? 'Unassigned',
        role: u?.role ?? '—',
        harvestCount: 1,
        totalWeightKg: w,
        revenue: rev,
      })
    }
  }
  const members = [...memberAgg.values()].sort((a, b) => b.totalWeightKg - a.totalWeightKg)

  // ── Waste revenue ──
  let wasteRevenue = 0
  for (const w of wasteRows) {
    wasteRevenue += estimateRevenue(w.route, Number(w.weightKg))
  }

  // ── ROI ──
  let baglogs = 0
  let batchesCompleted = 0
  let batchesFailed = 0
  for (const b of monthBatches) {
    baglogs += b.baglogCount ?? 0
    if (b.currentStage === 'completed') batchesCompleted += 1
    if (b.currentStage === 'failed') batchesFailed += 1
  }
  const baglogCost = baglogs * COST_PER_BAGLOG
  const operationalCost = totalHarvestKg * OPERATIONAL_COST_PER_KG
  const cost = baglogCost + operationalCost
  const revenue = harvestRevenue + wasteRevenue
  const profit = revenue - cost
  const roiPercent = cost > 0 ? (profit / cost) * 100 : 0

  // ── 6-month trend ──
  const trendMap = new Map<string, TrendPoint>()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - i, 1))
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
    trendMap.set(key, {
      month: key,
      label: MONTH_LABELS[d.getUTCMonth()],
      completed: 0,
      failed: 0,
      harvestKg: 0,
      revenue: 0,
    })
  }
  for (const h of trendHarvest) {
    const pt = trendMap.get(h.bucket)
    if (pt) {
      const w = Number(h.weightKg)
      pt.harvestKg += w
      pt.revenue += w * (h.pricePerKg ? Number(h.pricePerKg) : 0)
    }
  }
  for (const b of trendBatches) {
    const ref = b.completedAt ?? b.startedAt
    const key = `${ref.getUTCFullYear()}-${String(ref.getUTCMonth() + 1).padStart(2, '0')}`
    const pt = trendMap.get(key)
    if (pt) {
      if (b.currentStage === 'completed') pt.completed += 1
      if (b.currentStage === 'failed') pt.failed += 1
    }
  }
  const trend = [...trendMap.values()]

  const totalBatchOutcomes = batchesCompleted + batchesFailed
  const successRate = totalBatchOutcomes > 0 ? (batchesCompleted / totalBatchOutcomes) * 100 : 0

  const [yy, mm] = month.split('-').map(Number)
  const monthLabel = `${MONTH_LABELS[mm - 1]} ${yy}`

  return {
    month,
    monthLabel,
    members,
    roi: { revenue, cost, profit, roiPercent, baglogCost, operationalCost },
    trend,
    summary: {
      totalHarvestKg,
      totalRevenue: revenue,
      wasteRevenue,
      batchesCompleted,
      batchesFailed,
      successRate,
    },
  }
}

/** Recent month options for the report selector (last 12 months). */
export function recentMonthOptions(): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = []
  const now = new Date()
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
    const value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
    out.push({ value, label: `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear()}` })
  }
  return out
}
