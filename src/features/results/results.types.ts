import type { GenerationJob } from '../create/create.api'

export type ResultRecipe = {
  sourceSummary: string
  templateLabel: string
  intentText: string
  outputModeLabel: string
  qualityTierLabel: string
}

export type ResultsRouteState = {
  initialJob?: GenerationJob
  recipe?: ResultRecipe
}
