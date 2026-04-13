import { create } from 'zustand'
import { selectCreationAvailabilityState } from './runtime.selectors'
import type { CreationAvailabilityState, RuntimeSummary } from './runtime.types'

type RuntimeStore = {
  summary: RuntimeSummary | null
  availabilityState: CreationAvailabilityState
  refresh: () => Promise<void>
}

export function createRuntimeStore(fetcher: () => Promise<RuntimeSummary>) {
  return create<RuntimeStore>((set) => ({
    summary: null,
    availabilityState: 'bootstrapping',
    refresh: async () => {
      const summary = await fetcher()
      set({
        summary,
        availabilityState: selectCreationAvailabilityState(summary),
      })
    },
  }))
}

// Default store with a stub fetcher for dev/test; in production, wire to fetchRuntimeSummary
export const useRuntimeStore = create<RuntimeStore>((set) => ({
  summary: null,
  availabilityState: 'ready_local',
  refresh: async () => {
    // Will be wired to Tauri command in production
    set({ availabilityState: 'ready_local' })
  },
}))
