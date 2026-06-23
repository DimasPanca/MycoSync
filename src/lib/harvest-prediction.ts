import type { Batch } from '@/db/schema'

// Rule-based MVP harvest prediction. ML-based prediction is planned for V1.5.

const DAYS_TO_FIRST_FLUSH = 35 // from batch start to first harvest
const DAYS_BETWEEN_FLUSHES = 12 // typical rest between oyster flushes

export type HarvestPrediction = {
  /** Predicted date of the next harvest/flush */
  date: Date
  /** Days from now until predicted harvest (negative = overdue) */
  daysRemaining: number
  /** 0..1 heuristic confidence */
  confidence: number
  /** Human-readable basis for the estimate */
  basis: string
  /** Which flush number this prediction is for */
  flushNumber: number
}

/**
 * Predicts the next harvest for a batch.
 * - No harvests yet → first flush at start + 35d (or batch.estimatedHarvestDate)
 * - Existing harvests → last harvest + ~12d
 */
export function predictNextHarvest(
  batch: Pick<Batch, 'startedAt' | 'estimatedHarvestDate' | 'currentStage'>,
  harvestCount: number,
  lastHarvestAt: Date | null
): HarvestPrediction | null {
  // Terminal batches have no upcoming harvest
  if (batch.currentStage === 'failed') return null
  if (batch.currentStage === 'completed' && harvestCount > 0) {
    // Completed batches may still flush again but we stop predicting after completion
    return null
  }

  let date: Date
  let basis: string
  let confidence: number

  if (harvestCount === 0) {
    date = batch.estimatedHarvestDate
      ? new Date(batch.estimatedHarvestDate)
      : new Date(batch.startedAt.getTime() + DAYS_TO_FIRST_FLUSH * 24 * 60 * 60 * 1000)
    basis = `First flush — start + ${DAYS_TO_FIRST_FLUSH} days`
    confidence = batch.currentStage === 'fruiting' ? 0.8 : 0.6
  } else {
    const base = lastHarvestAt ?? batch.startedAt
    date = new Date(base.getTime() + DAYS_BETWEEN_FLUSHES * 24 * 60 * 60 * 1000)
    basis = `Flush #${harvestCount + 1} — last harvest + ${DAYS_BETWEEN_FLUSHES} days`
    confidence = 0.7
  }

  const daysRemaining = Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000))

  return {
    date,
    daysRemaining,
    confidence,
    basis,
    flushNumber: harvestCount + 1,
  }
}
