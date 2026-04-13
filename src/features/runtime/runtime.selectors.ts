import type { CreationAvailabilityState, RuntimeSummary } from './runtime.types'

export function selectCreationAvailabilityState(
  summary: RuntimeSummary
): CreationAvailabilityState {
  if (
    summary.runtimeStatus === 'checking_system' ||
    summary.runtimeStatus === 'ready_to_download' ||
    summary.runtimeStatus === 'downloading' ||
    summary.runtimeStatus === 'installing'
  ) {
    return 'bootstrapping'
  }

  if (!summary.hasDefaultModel || !summary.hasAudioDeps || !summary.hasDiskCapacity) {
    return 'blocked'
  }

  if (!summary.deviceEligible && summary.cloudFallbackAvailable) {
    return 'limited'
  }

  if (!summary.deviceEligible) {
    return 'blocked'
  }

  return summary.cloudFallbackAvailable ? 'ready_cloud_optional' : 'ready_local'
}
