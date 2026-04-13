import { invoke } from '@tauri-apps/api/core'
import type { RuntimeSummary } from './runtime.types'

export function fetchRuntimeSummary() {
  return invoke<RuntimeSummary>('get_runtime_summary')
}
