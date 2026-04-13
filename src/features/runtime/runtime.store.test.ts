import { describe, expect, it } from 'vitest'
import { createRuntimeStore } from './runtime.store'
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

describe('runtime.store', () => {
  it('maps backend runtime summary into blocked state', async () => {
    const store = createRuntimeStore(() =>
      Promise.resolve(
        makeSummary({ runtimeStatus: 'error', hasDefaultModel: false, hasAudioDeps: false })
      )
    )

    await store.getState().refresh()
    expect(store.getState().availabilityState).toBe('blocked')
  })

  it('maps ready summary into ready_local state', async () => {
    const store = createRuntimeStore(() =>
      Promise.resolve(makeSummary({}))
    )

    await store.getState().refresh()
    expect(store.getState().availabilityState).toBe('ready_local')
  })
})
