import { create } from 'zustand'
import { selectCreationAvailabilityState } from './runtime.selectors'
import type { CreationAvailabilityState, RuntimeSummary } from './runtime.types'
import { fetchRuntimeSummary } from './runtime.api'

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

export const useRuntimeStore = create<RuntimeStore>((set) => ({
  summary: null,
  availabilityState: 'bootstrapping',
  refresh: async () => {
    try {
      const summary = await fetchRuntimeSummary()
      set({
        summary,
        availabilityState: selectCreationAvailabilityState(summary),
      })
    } catch {
      // Outside Tauri context (dev/test) — fall back to ready_local
      set({ availabilityState: 'ready_local' })
    }
  },
}))
