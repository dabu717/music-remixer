import { invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import type {
  InstallPlan,
  InstallPlanRequest,
  MachineInspection,
  ModelBundle,
  OnboardingConfig,
  OnboardingProgress,
} from './onboarding.types'

export function fetchOnboardingConfig() {
  return invoke<OnboardingConfig>('get_onboarding_config')
}

export function fetchModelBundles() {
  return invoke<ModelBundle[]>('get_model_bundles')
}

export function inspectMachine() {
  return invoke<MachineInspection>('inspect_machine')
}

export function previewInstallPlan(inspection: MachineInspection, request: InstallPlanRequest) {
  return invoke<InstallPlan>('preview_install_plan', {
    inspection,
    request,
  })
}

export function startOnboardingInstall(plan: InstallPlan) {
  return invoke<InstallPlan>('start_onboarding_install', {
    plan,
  })
}

export function fetchOnboardingInstallProgress() {
  return invoke<OnboardingProgress>('get_onboarding_install_progress')
}

export async function pickInstallDirectory(defaultPath: string | null) {
  const selected = await open({
    directory: true,
    multiple: false,
    defaultPath: defaultPath ?? undefined,
  })

  return typeof selected === 'string' ? selected : null
}
