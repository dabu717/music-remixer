import { invoke } from '@tauri-apps/api/core'
import type { RuntimeRepairStatus, RuntimeSummary } from './runtime.types'

export function fetchRuntimeSummary() {
  return invoke<RuntimeSummary>('get_runtime_summary')
}

export function startRuntimeRepair() {
  return invoke<RuntimeRepairStatus>('start_runtime_repair')
}

export function fetchRuntimeRepairStatus() {
  return invoke<RuntimeRepairStatus>('get_runtime_repair_status')
}
