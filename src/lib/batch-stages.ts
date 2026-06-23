import type { BatchStage } from '@/db/schema'

// Ordered, non-terminal production stages
export const PRODUCTION_STAGES: BatchStage[] = [
  'preparation',
  'sterilization',
  'inoculation',
  'incubation',
  'fruiting',
]

/** Stages that have an associated digital checklist that gates progression. */
export const CHECKLIST_STAGES: BatchStage[] = ['preparation', 'sterilization', 'inoculation']

export function nextStage(stage: BatchStage): BatchStage | null {
  const i = PRODUCTION_STAGES.indexOf(stage)
  if (i < 0 || i >= PRODUCTION_STAGES.length - 1) return null
  return PRODUCTION_STAGES[i + 1]
}

export function stageHasChecklist(stage: BatchStage): boolean {
  return CHECKLIST_STAGES.includes(stage)
}

export function isTerminalStage(stage: BatchStage): boolean {
  return stage === 'completed' || stage === 'failed'
}
