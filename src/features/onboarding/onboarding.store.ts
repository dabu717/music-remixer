import { create } from 'zustand'
import { isTauri } from '@tauri-apps/api/core'
import { fetchOnboardingConfig } from './onboarding.api'
import type { OnboardingConfig } from './onboarding.types'

type OnboardingStore = {
  config: OnboardingConfig | null
  completed: boolean
  resolved: boolean
  errorMessage: string | null
  entryPath: '/' | '/onboarding'
  refresh: () => Promise<void>
}

export function createOnboardingStore(fetcher: () => Promise<OnboardingConfig>) {
  return create<OnboardingStore>((set) => ({
    config: null,
    completed: false,
    resolved: false,
    errorMessage: null,
    entryPath: '/onboarding',
    refresh: async () => {
      try {
        const config = await fetcher()
        set({
          config,
          completed: config.completed,
          resolved: true,
          errorMessage: null,
          entryPath: config.completed ? '/' : '/onboarding',
        })
      } catch (error) {
        if (isTauri()) {
          set({
            config: null,
            completed: false,
            resolved: true,
            errorMessage: error instanceof Error ? error.message : '未知错误',
            entryPath: '/onboarding',
          })
          return
        }
        set({
          config: null,
          completed: false,
          resolved: true,
          errorMessage: null,
          entryPath: '/onboarding',
        })
      }
    },
  }))
}

export const useOnboardingStore = create<OnboardingStore>((set) => ({
  config: null,
  completed: false,
  resolved: false,
  errorMessage: null,
  entryPath: '/onboarding',
  refresh: async () => {
    try {
      const config = await fetchOnboardingConfig()
      set({
        config,
        completed: config.completed,
        resolved: true,
        errorMessage: null,
        entryPath: config.completed ? '/' : '/onboarding',
      })
    } catch {
      if (isTauri()) {
        set({
          config: null,
          completed: false,
          resolved: true,
          errorMessage: '无法读取初始化配置，请稍后重试。',
          entryPath: '/onboarding',
        })
        return
      }
      // Outside Tauri context (dev/test) — mark resolved to avoid blocking.
      set({
        config: null,
        completed: false,
        resolved: true,
        errorMessage: null,
        entryPath: '/onboarding',
      })
    }
  },
}))
