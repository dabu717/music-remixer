export type ModelBundleId = 'light' | 'standard' | 'high_quality'
export type DownloadSource = 'modelscope' | 'huggingface'

export type DiskCandidate = {
  id: string
  name: string
  mountPoint: string
  writable: boolean
  freeBytes: number
  totalBytes: number
}

export type ModelBundle = {
  id: ModelBundleId
  title: string
  configPath: string
  lmModelPath: string
  estimatedSizeBytes: number
  minVramGb: number
}

export type MachineInspection = {
  platform: 'macos' | 'windows' | 'linux'
  chipLabel: string
  gpuLabel: string
  gpuKind: 'apple_silicon' | 'discrete' | 'integrated' | 'cpu_only'
  vramGb: number | null
  systemMemoryGb: number
  recommendedBundleId: ModelBundleId
  recommendedDiskId: string
  disks: DiskCandidate[]
}

export type InstallPlan = {
  selectedDiskId: string
  rootPath: string
  modelsPath: string
  libraryPath: string
  dbPath: string
  cachePath: string
  logsPath: string
  bundleId: ModelBundleId
  downloadSource: DownloadSource
}

export type InstallPlanRequest = {
  selectedDiskId: string | null
  customRootPath: string | null
  bundleId: ModelBundleId
  downloadSource: DownloadSource
}

export type OnboardingProgress = {
  stage:
    | 'create_directories'
    | 'sync_python'
    | 'install_dependencies'
    | 'download_models'
    | 'init_database'
    | 'validate_runtime'
  progressPercent: number
  message: string
  errorMessage: string | null
}

export type OnboardingConfig = {
  completed: boolean
  selectedDiskId: string | null
  rootPath: string | null
  modelsPath: string | null
  libraryPath: string | null
  dbPath: string | null
  cachePath: string | null
  logsPath: string | null
  selectedBundleId: ModelBundleId | null
  downloadSource: DownloadSource
}

export type OnboardingSnapshot = {
  completed: boolean
  phase:
    | 'idle'
    | 'detecting'
    | 'reviewing_machine'
    | 'configuring_install'
    | 'installing'
    | 'completed'
    | 'failed'
  inspection: MachineInspection | null
  bundles: ModelBundle[]
  installPlan: InstallPlan | null
  progress: OnboardingProgress | null
}
