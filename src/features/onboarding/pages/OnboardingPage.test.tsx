import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OnboardingPage } from './OnboardingPage'

const baseSnapshot = {
  completed: false,
  phase: 'reviewing_machine' as const,
  inspection: {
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
  },
  bundles: [],
  installPlan: null,
  progress: null,
}

describe('OnboardingPage', () => {
  it('renders machine summary during reviewing_machine phase', () => {
    render(<OnboardingPage snapshot={baseSnapshot} />)

    expect(screen.getByText('Apple M3 Pro')).toBeInTheDocument()
    expect(screen.getByText('推荐方案')).toBeInTheDocument()
    expect(screen.getByText('标准')).toBeInTheDocument()
    expect(screen.getByText('/Volumes/ExternalSSD')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '机器检测结果' }).parentElement).toHaveClass(
      'text-center'
    )
    expect(screen.getByRole('heading', { name: '机器检测结果' }).closest('section')).toHaveClass(
      'min-h-screen',
      'justify-center'
    )
  })

  it('falls back to standard bundle paths when bundles are missing', () => {
    render(<OnboardingPage snapshot={baseSnapshot} />)

    expect(screen.getByText('acestep-v15-xl-base')).toBeInTheDocument()
    expect(screen.getByText('acestep-5Hz-lm-1.7B')).toBeInTheDocument()
  })

  it('calls continue and rescan handlers from the summary actions', () => {
    const onContinue = vi.fn()
    const onRescan = vi.fn()

    render(
      <OnboardingPage snapshot={baseSnapshot} onContinue={onContinue} onRescan={onRescan} />
    )

    fireEvent.click(screen.getByRole('button', { name: '继续' }))
    fireEvent.click(screen.getByRole('button', { name: '重新检测' }))

    expect(onContinue).toHaveBeenCalledTimes(1)
    expect(onRescan).toHaveBeenCalledTimes(1)
  })

  it('shows unknown vram when the hardware reading is unavailable', () => {
    render(
      <OnboardingPage
        snapshot={{
          ...baseSnapshot,
          inspection: {
            ...baseSnapshot.inspection,
            vramGb: null,
          },
        }}
      />
    )

    expect(screen.getByText('未知')).toBeInTheDocument()
    expect(screen.queryByText('0 GB')).not.toBeInTheDocument()
  })

  it('lets the user switch bundle and browse for a custom install directory', async () => {
    const user = userEvent.setup()
    const onBrowseDirectory = vi.fn().mockResolvedValue(undefined)

    render(
      <OnboardingPage
        snapshot={{
          ...baseSnapshot,
          phase: 'configuring_install',
          bundles: [
            {
              id: 'light',
              title: '轻量',
              configPath: 'acestep-v15-xl-turbo',
              lmModelPath: 'acestep-5Hz-lm-0.6B',
              estimatedSizeBytes: 20 * 1024 * 1024 * 1024,
              minVramGb: 12,
            },
            {
              id: 'standard',
              title: '标准',
              configPath: 'acestep-v15-xl-base',
              lmModelPath: 'acestep-5Hz-lm-1.7B',
              estimatedSizeBytes: 23 * 1024 * 1024 * 1024,
              minVramGb: 20,
            },
            {
              id: 'high_quality',
              title: '高质量',
              configPath: 'acestep-v15-xl-sft',
              lmModelPath: 'acestep-5Hz-lm-4B',
              estimatedSizeBytes: 27 * 1024 * 1024 * 1024,
              minVramGb: 24,
            },
          ],
          installPlan: {
            selectedDiskId: 'disk-b',
            rootPath: '/Volumes/ExternalSSD/local-music-remixer',
            modelsPath: '/Volumes/ExternalSSD/local-music-remixer/models',
            libraryPath: '/Volumes/ExternalSSD/local-music-remixer/library',
            dbPath: '/Volumes/ExternalSSD/local-music-remixer/db/app.sqlite',
            cachePath: '/Volumes/ExternalSSD/local-music-remixer/cache',
            logsPath: '/Volumes/ExternalSSD/local-music-remixer/logs',
            bundleId: 'standard',
            downloadSource: 'modelscope',
          },
        }}
        onBrowseDirectory={onBrowseDirectory}
      />
    )

    expect(screen.getByText('轻量')).toBeInTheDocument()
    expect(screen.getAllByText('标准').length).toBeGreaterThan(0)
    expect(screen.getByText('高质量')).toBeInTheDocument()
    expect(screen.getAllByText('推荐').length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: '安装位置' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '安装磁盘' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '安装目录' })).not.toBeInTheDocument()
    expect(screen.getByText('第 2 步 / 共 2 步')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '查看明细' })).toHaveLength(3)
    expect(screen.getByRole('heading', { name: '安装确认' }).closest('section')).toHaveClass(
      'min-h-screen',
      'items-start'
    )
    expect(screen.getByText('下载与后续修复默认沿用该下载源。')).toBeInTheDocument()
    expect(screen.getAllByText('ModelScope').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: '更改目录' }))

    expect(onBrowseDirectory).toHaveBeenCalledTimes(1)
  })

  it('shows install stages and total progress during installation', () => {
    render(
      <OnboardingPage
        snapshot={{
          ...baseSnapshot,
          phase: 'installing',
          installPlan: {
            selectedDiskId: 'disk-b',
            rootPath: '/Volumes/ExternalSSD/local-music-remixer',
            modelsPath: '/Volumes/ExternalSSD/local-music-remixer/models',
            libraryPath: '/Volumes/ExternalSSD/local-music-remixer/library',
            dbPath: '/Volumes/ExternalSSD/local-music-remixer/db/app.sqlite',
            cachePath: '/Volumes/ExternalSSD/local-music-remixer/cache',
            logsPath: '/Volumes/ExternalSSD/local-music-remixer/logs',
            bundleId: 'standard',
            downloadSource: 'modelscope',
          },
          progress: {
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
          },
        }}
      />
    )

    expect(screen.getByText('正在下载标准方案模型。')).toBeInTheDocument()
    expect(screen.getByText('76%')).toBeInTheDocument()
    expect(screen.getByText('下载模型方案')).toBeInTheDocument()
    expect(screen.getByText('4 / 6 steps completed')).toBeInTheDocument()
    expect(screen.getByText('model-00004-of-00004.safetensors')).toBeInTheDocument()
    expect(screen.getByText('12.4 MB/s')).toBeInTheDocument()
    expect(screen.getByText('ETA 01:42')).toBeInTheDocument()
    expect(screen.getByText('当前文件')).toBeInTheDocument()
    expect(screen.getByText('当前模型')).toBeInTheDocument()
  })
})
