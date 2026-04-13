import { describe, expect, it } from 'vitest'
import { selectCreationAvailabilityState } from './runtime.selectors'

describe('selectCreationAvailabilityState', () => {
  it('returns blocked when required dependencies are missing', () => {
    expect(
      selectCreationAvailabilityState({
        runtimeStatus: 'error',
        hasDefaultModel: false,
        hasAudioDeps: false,
        hasDiskCapacity: true,
        deviceEligible: true,
        cloudFallbackAvailable: false,
      })
    ).toBe('blocked')
  })

  it('returns limited when device is weak but cloud fallback exists', () => {
    expect(
      selectCreationAvailabilityState({
        runtimeStatus: 'degraded',
        hasDefaultModel: true,
        hasAudioDeps: true,
        hasDiskCapacity: true,
        deviceEligible: false,
        cloudFallbackAvailable: true,
      })
    ).toBe('limited')
  })

  it('returns ready_local when the local stack is healthy', () => {
    expect(
      selectCreationAvailabilityState({
        runtimeStatus: 'ready',
        hasDefaultModel: true,
        hasAudioDeps: true,
        hasDiskCapacity: true,
        deviceEligible: true,
        cloudFallbackAvailable: false,
      })
    ).toBe('ready_local')
  })

  it('returns bootstrapping during system check', () => {
    expect(
      selectCreationAvailabilityState({
        runtimeStatus: 'checking_system',
        hasDefaultModel: false,
        hasAudioDeps: false,
        hasDiskCapacity: true,
        deviceEligible: true,
        cloudFallbackAvailable: false,
      })
    ).toBe('bootstrapping')
  })

  it('returns ready_cloud_optional when cloud fallback is available and device is eligible', () => {
    expect(
      selectCreationAvailabilityState({
        runtimeStatus: 'ready',
        hasDefaultModel: true,
        hasAudioDeps: true,
        hasDiskCapacity: true,
        deviceEligible: true,
        cloudFallbackAvailable: true,
      })
    ).toBe('ready_cloud_optional')
  })
})
