import { create } from 'zustand'
import { selectCreationAvailabilityState } from './runtime.selectors'
import type {
  CreationAvailabilityState,
  RuntimeRepairStatus,
  RuntimeSummary,
} from './runtime.types'
import {
  fetchRuntimeRepairStatus,
  fetchRuntimeSummary,
  startRuntimeRepair,
} from './runtime.api'

const idleRepairStatus: RuntimeRepairStatus = {
  status: 'idle',
  progressPercent: 0,
  step: '未开始修复',
  message: '还没有发起环境修复。',
  errorMessage: null,
}

type RuntimeStoreServices = {
  startRepair: () => Promise<RuntimeRepairStatus>
  fetchRepairStatus: () => Promise<RuntimeRepairStatus>
}

type RuntimeStore = {
  summary: RuntimeSummary | null
  availabilityState: CreationAvailabilityState
  repairStatus: RuntimeRepairStatus
  refresh: () => Promise<void>
  startRepair: () => Promise<void>
  syncRepairStatus: () => Promise<void>
}

export function createRuntimeStore(
  fetcher: () => Promise<RuntimeSummary>,
  services?: Partial<RuntimeStoreServices>
) {
  return create<RuntimeStore>((set, get) => ({
    summary: null,
    availabilityState: 'bootstrapping',
    repairStatus: idleRepairStatus,
    refresh: async () => {
      const summary = await fetcher()
      set({
        summary,
        availabilityState: selectCreationAvailabilityState(summary),
      })
    },
    startRepair: async () => {
      try {
        const repairStatus = await (services?.startRepair ?? startRuntimeRepair)()
        set({ repairStatus })
      } catch (error) {
        set({
          repairStatus: {
            status: 'failed',
            progressPercent: 0,
            step: '启动模型下载失败',
            message: '修复流程启动失败。',
            errorMessage: error instanceof Error ? error.message : '未知错误',
          },
        })
      }
    },
    syncRepairStatus: async () => {
      try {
        const repairStatus = await (services?.fetchRepairStatus ?? fetchRuntimeRepairStatus)()
        set({ repairStatus })
        if (repairStatus.status === 'succeeded') {
          await get().refresh()
        }
      } catch (error) {
        set({
          repairStatus: {
            status: 'failed',
            progressPercent: 0,
            step: '读取模型下载状态失败',
            message: '无法刷新修复进度。',
            errorMessage: error instanceof Error ? error.message : '未知错误',
          },
        })
      }
    },
  }))
}

export const useRuntimeStore = create<RuntimeStore>((set, get) => ({
  summary: null,
  availabilityState: 'bootstrapping',
  repairStatus: idleRepairStatus,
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
  startRepair: async () => {
    try {
      const repairStatus = await startRuntimeRepair()
      set({ repairStatus })
    } catch (error) {
      set({
        repairStatus: {
          status: 'failed',
          progressPercent: 0,
          step: '启动模型下载失败',
          message: '修复流程启动失败。',
          errorMessage: error instanceof Error ? error.message : '未知错误',
        },
      })
    }
  },
  syncRepairStatus: async () => {
    try {
      const repairStatus = await fetchRuntimeRepairStatus()
      set({ repairStatus })
      if (repairStatus.status === 'succeeded') {
        await get().refresh()
      }
    } catch (error) {
      set({
        repairStatus: {
          status: 'failed',
          progressPercent: 0,
          step: '读取模型下载状态失败',
          message: '无法刷新修复进度。',
          errorMessage: error instanceof Error ? error.message : '未知错误',
        },
      })
    }
  },
}))
