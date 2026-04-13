import { describe, expect, it } from 'vitest'
import { selectCreationAvailabilityState } from './runtime.selectors'
import type { RuntimeSummary } from './runtime.types'

function makeSummary(overrides: Partial<RuntimeSummary>): RuntimeSummary {
  return {
    runtimeStatus: 'ready',
    hasDefaultModel: true,
    hasAudioDeps: true,
    hasDiskCapacity: true,
    deviceEligible: true,
    cloudFallbackAvailable: false,
    hasPython: true,
    hasUv: true,
    ...overrides,
  }
}

describe('selectCreationAvailabilityState', () => {
  it('returns blocked when required dependencies are missing', () => {
    expect(
      selectCreationAvailabilityState(
        makeSummary({ runtimeStatus: 'error', hasDefaultModel: false, hasAudioDeps: false })
      )
    ).toBe('blocked')
  })

  it('returns limited when device is weak but cloud fallback exists', () => {
    expect(
      selectCreationAvailabilityState(
        makeSummary({ runtimeStatus: 'degraded', deviceEligible: false, cloudFallbackAvailable: true })
      )
    ).toBe('limited')
  })

  it('returns ready_local when the local stack is healthy', () => {
    expect(
      selectCreationAvailabilityState(makeSummary({}))
    ).toBe('ready_local')
  })

  it('returns bootstrapping during system check', () => {
    expect(
      selectCreationAvailabilityState(
        makeSummary({ runtimeStatus: 'checking_system', hasDefaultModel: false, hasAudioDeps: false })
      )
    ).toBe('bootstrapping')
  })

  it('returns ready_cloud_optional when cloud fallback is available and device is eligible', () => {
    expect(
      selectCreationAvailabilityState(
        makeSummary({ cloudFallbackAvailable: true })
      )
    ).toBe('ready_cloud_optional')
  })
})
