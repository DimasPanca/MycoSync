import type { WasteRoute } from '@/db/schema'

// Estimated resale/processing value per kg of baglog waste by disposal route (IDR/kg).
// Rule-based MVP figures for the circular-economy revenue estimate.
export const WASTE_ROUTE_RATES: Record<WasteRoute, number> = {
  biomass: 800, // briket fuel
  compost: 500, // vermicompost / cacing
  animal_feed: 1000,
  other: 300,
  landfill: 0,
}

/** Routes that divert waste away from landfill (counted in circular score). */
export function isDiverted(route: WasteRoute): boolean {
  return route !== 'landfill'
}

export function estimateRevenue(route: WasteRoute, weightKg: number): number {
  return WASTE_ROUTE_RATES[route] * weightKg
}
