import { describe, expect, it } from 'vitest'
import { createRuntimeStore } from './runtime.store'

describe('runtime.store', () => {
  it('maps backend runtime summary into blocked state', async () => {
    const store = createRuntimeStore(() =>
      Promise.resolve({
        runtimeStatus: 'error' as const,
        hasDefaultModel: false,
        hasAudioDeps: false,
        hasDiskCapacity: true,
        deviceEligible: true,
        cloudFallbackAvailable: false,
      })
    )

    await store.getState().refresh()
    expect(store.getState().availabilityState).toBe('blocked')
  })

  it('maps ready summary into ready_local state', async () => {
    const store = createRuntimeStore(() =>
      Promise.resolve({
        runtimeStatus: 'ready' as const,
        hasDefaultModel: true,
        hasAudioDeps: true,
        hasDiskCapacity: true,
        deviceEligible: true,
        cloudFallbackAvailable: false,
      })
    )

    await store.getState().refresh()
    expect(store.getState().availabilityState).toBe('ready_local')
  })
})
