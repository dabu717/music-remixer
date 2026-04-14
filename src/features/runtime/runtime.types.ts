export type RuntimeStatus =
  | 'checking_system'
  | 'ready_to_download'
  | 'downloading'
  | 'installing'
  | 'ready'
  | 'degraded'
  | 'error'

export type CreationAvailabilityState =
  | 'bootstrapping'
  | 'blocked'
  | 'limited'
  | 'ready_local'
  | 'ready_cloud_optional'
  | 'generation_failed'

export type RuntimeSummary = {
  runtimeStatus: RuntimeStatus
  hasDefaultModel: boolean
  hasAudioDeps: boolean
  hasDiskCapacity: boolean
  deviceEligible: boolean
  cloudFallbackAvailable: boolean
  hasPython: boolean
  hasUv: boolean
}

export type RuntimeRepairStatus = {
  status: 'idle' | 'running' | 'succeeded' | 'failed'
  progressPercent: number
  step: string
  message: string
  errorMessage: string | null
}
