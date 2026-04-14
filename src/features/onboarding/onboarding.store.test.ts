import { describe, expect, it, vi } from 'vitest'
import { createOnboardingStore } from './onboarding.store'
import type { OnboardingConfig } from './onboarding.types'

vi.mock('@tauri-apps/api/core', () => ({
  isTauri: () => false,
}))

function makeConfig(overrides: Partial<OnboardingConfig>): OnboardingConfig {
  return {
    completed: false,
    selectedDiskId: null,
    rootPath: null,
    modelsPath: null,
    libraryPath: null,
    dbPath: null,
    cachePath: null,
    logsPath: null,
    selectedBundleId: null,
    downloadSource: 'modelscope',
    ...overrides,
  }
}

describe('onboarding.store', () => {
  it('routes to onboarding when the flow is not completed', async () => {
    const store = createOnboardingStore(() => Promise.resolve(makeConfig({ completed: false })))

    await store.getState().refresh()

    expect(store.getState().entryPath).toBe('/onboarding')
    expect(store.getState().completed).toBe(false)
    expect(store.getState().resolved).toBe(true)
  })

  it('keeps errorMessage empty when fetch fails outside tauri', async () => {
    const store = createOnboardingStore(() => Promise.reject(new Error('boom')))

    await store.getState().refresh()

    expect(store.getState().resolved).toBe(true)
    expect(store.getState().completed).toBe(false)
    expect(store.getState().entryPath).toBe('/onboarding')
    expect(store.getState().errorMessage).toBeNull()
  })
})
