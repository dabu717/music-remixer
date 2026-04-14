import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OnboardingRoute } from './OnboardingRoute'

const storeState = {
  errorMessage: null as string | null,
  refresh: vi.fn().mockResolvedValue(undefined),
}

const inspection = {
  platform: 'macos' as const,
  chipLabel: 'Apple M3 Pro',
  gpuLabel: 'Apple GPU',
  gpuKind: 'apple_silicon' as const,
  vramGb: 18,
  systemMemoryGb: 18,
  recommendedBundleId: 'standard' as const,
  recommendedDiskId: 'disk-b',
  disks: [
    {
      id: 'disk-b',
      name: 'External SSD',
      mountPoint: '/Volumes/ExternalSSD',
      writable: true,
      freeBytes: 900 * 1024 * 1024 * 1024,
      totalBytes: 1024 * 1024 * 1024 * 1024,
    },
  ],
}

const bundles = [
  {
    id: 'light' as const,
    title: '轻量',
    configPath: 'acestep-v15-xl-turbo',
    lmModelPath: 'acestep-5Hz-lm-0.6B',
    estimatedSizeBytes: 20 * 1024 * 1024 * 1024,
    minVramGb: 12,
  },
  {
    id: 'standard' as const,
    title: '标准',
    configPath: 'acestep-v15-xl-base',
    lmModelPath: 'acestep-5Hz-lm-1.7B',
    estimatedSizeBytes: 23 * 1024 * 1024 * 1024,
    minVramGb: 20,
  },
]

const installPlan = {
  selectedDiskId: 'disk-b',
  rootPath: '/Volumes/ExternalSSD/local-music-remixer',
  modelsPath: '/Volumes/ExternalSSD/local-music-remixer/models',
  libraryPath: '/Volumes/ExternalSSD/local-music-remixer/library',
  dbPath: '/Volumes/ExternalSSD/local-music-remixer/db/app.sqlite',
  cachePath: '/Volumes/ExternalSSD/local-music-remixer/cache',
  logsPath: '/Volumes/ExternalSSD/local-music-remixer/logs',
  bundleId: 'standard' as const,
  downloadSource: 'modelscope' as const,
}

const api = vi.hoisted(() => ({
  inspectMachine: vi.fn(),
  fetchModelBundles: vi.fn(),
  previewInstallPlan: vi.fn(),
  pickInstallDirectory: vi.fn(),
  startOnboardingInstall: vi.fn(),
  fetchOnboardingInstallProgress: vi.fn(),
}))

vi.mock('../onboarding.store', () => ({
  useOnboardingStore: (selector?: (state: typeof storeState) => unknown) =>
    selector ? selector(storeState) : storeState,
}))

vi.mock('../onboarding.api', () => api)

describe('OnboardingRoute', () => {
  beforeEach(() => {
    storeState.errorMessage = null
    storeState.refresh.mockClear()
    api.inspectMachine.mockResolvedValue(inspection)
    api.fetchModelBundles.mockResolvedValue(bundles)
    api.previewInstallPlan.mockResolvedValue(installPlan)
    api.pickInstallDirectory.mockResolvedValue(null)
    api.startOnboardingInstall.mockResolvedValue(installPlan)
    api.fetchOnboardingInstallProgress.mockResolvedValue({
      stage: 'download_models',
      progressPercent: 76,
      message: '正在下载标准方案模型。',
      errorMessage: null,
      downloadTelemetry: {
        currentFile: 'model-00004-of-00004.safetensors',
        currentModel: 'acestep-v15-xl-base',
        completedFiles: 4,
        totalFiles: 12,
        bytesPerSecond: 13002342,
        etaSeconds: 102,
      },
    })
  })

  it('loads the detected machine snapshot and advances to install confirmation', async () => {
    const user = userEvent.setup()

    render(<OnboardingRoute />)

    expect(await screen.findByText('Apple M3 Pro')).toBeInTheDocument()
    expect(api.previewInstallPlan).toHaveBeenCalledTimes(1)
    expect(api.previewInstallPlan).toHaveBeenCalledWith(inspection, {
      selectedDiskId: 'disk-b',
      customRootPath: null,
      bundleId: 'standard',
      downloadSource: 'modelscope',
    })

    await user.click(screen.getByRole('button', { name: '继续' }))

    expect(await screen.findByText('安装确认')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '更改目录' })).toBeInTheDocument()
  })

  it('starts installation and shows the live onboarding progress', async () => {
    const user = userEvent.setup()

    render(<OnboardingRoute />)

    await screen.findByText('Apple M3 Pro')
    await user.click(screen.getByRole('button', { name: '继续' }))
    await screen.findByText('安装确认')

    await user.click(screen.getByRole('button', { name: '开始下载并安装' }))

    expect(api.startOnboardingInstall).toHaveBeenCalledWith(installPlan)
    expect(await screen.findByText('正在下载标准方案模型。')).toBeInTheDocument()
    expect(screen.getByText('76%')).toBeInTheDocument()
    expect(screen.getByText('model-00004-of-00004.safetensors')).toBeInTheDocument()
  })

  it('shows directory picker feedback and refreshes the install path after selection', async () => {
    const user = userEvent.setup()
    let resolvePicker: ((value: string | null) => void) | undefined
    api.pickInstallDirectory.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePicker = resolve
        })
    )
    api.previewInstallPlan
      .mockResolvedValueOnce(installPlan)
      .mockResolvedValueOnce({
        ...installPlan,
        rootPath: '/Volumes/FastSSD/RemixLab',
        modelsPath: '/Volumes/FastSSD/RemixLab/models',
        libraryPath: '/Volumes/FastSSD/RemixLab/library',
        dbPath: '/Volumes/FastSSD/RemixLab/db/app.sqlite',
        cachePath: '/Volumes/FastSSD/RemixLab/cache',
        logsPath: '/Volumes/FastSSD/RemixLab/logs',
      })

    render(<OnboardingRoute />)

    await screen.findByText('Apple M3 Pro')
    await user.click(screen.getByRole('button', { name: '继续' }))
    await screen.findByText('安装确认')

    await user.click(screen.getByRole('button', { name: '更改目录' }))

    expect(api.pickInstallDirectory).toHaveBeenCalledWith(
      '/Volumes/ExternalSSD/local-music-remixer'
    )
    expect(screen.getByRole('button', { name: '正在打开目录选择器…' })).toBeInTheDocument()

    resolvePicker?.('/Volumes/FastSSD/RemixLab')

    expect((await screen.findAllByText('/Volumes/FastSSD/RemixLab')).length).toBeGreaterThan(0)
    expect(api.previewInstallPlan).toHaveBeenLastCalledWith(inspection, {
      selectedDiskId: 'disk-b',
      customRootPath: '/Volumes/FastSSD/RemixLab',
      bundleId: 'standard',
      downloadSource: 'modelscope',
    })
  })
})
