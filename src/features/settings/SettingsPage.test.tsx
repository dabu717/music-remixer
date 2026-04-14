import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useOnboardingStore } from '../onboarding/onboarding.store'
import { SettingsPage } from './pages/SettingsPage'
import { useRuntimeStore } from '../runtime/runtime.store'

afterEach(() => {
  useRuntimeStore.setState({
    summary: null,
    availabilityState: 'bootstrapping',
    repairStatus: {
      status: 'idle',
      progressPercent: 0,
      step: '未开始修复',
      message: '还没有发起环境修复。',
      errorMessage: null,
    },
  })
  useOnboardingStore.setState({
    config: null,
    completed: false,
    resolved: false,
    errorMessage: null,
    entryPath: '/onboarding',
  })
})

it('shows the repair card when creation is blocked', () => {
  render(<SettingsPage availabilityState="blocked" />)
  expect(screen.getByText('先修复创作环境')).toBeInTheDocument()
})

it('does not show the repair card when ready', () => {
  render(<SettingsPage availabilityState="ready_local" />)
  expect(screen.queryByText('先修复创作环境')).not.toBeInTheDocument()
})

it('renders the planned settings content groups', () => {
  render(<SettingsPage availabilityState="limited" />)

  expect(screen.getByText('本地优先')).toBeInTheDocument()
  expect(screen.getByText('默认模型状态')).toBeInTheDocument()
  expect(screen.getByText('缓存位置')).toBeInTheDocument()
  expect(screen.getByText('默认来源声明')).toBeInTheDocument()
})

it('shows the configured storage paths from onboarding', () => {
  useOnboardingStore.setState({
    config: {
      completed: true,
      selectedDiskId: 'disk-b',
      rootPath: '/Volumes/ExternalSSD/local-music-remixer',
      modelsPath: '/Volumes/ExternalSSD/local-music-remixer/models',
      libraryPath: '/Volumes/ExternalSSD/local-music-remixer/library',
      dbPath: '/Volumes/ExternalSSD/local-music-remixer/db/app.sqlite',
      cachePath: '/Volumes/ExternalSSD/local-music-remixer/cache',
      logsPath: '/Volumes/ExternalSSD/local-music-remixer/logs',
      selectedBundleId: 'standard',
      downloadSource: 'modelscope',
    },
    completed: true,
    resolved: true,
    errorMessage: null,
    entryPath: '/',
  })

  render(<SettingsPage availabilityState="ready_local" />)

  expect(screen.getByText('/Volumes/ExternalSSD/local-music-remixer/cache')).toBeInTheDocument()
  expect(screen.getByText('/Volumes/ExternalSSD/local-music-remixer/library')).toBeInTheDocument()
})

it('starts runtime repair and shows progress feedback', async () => {
  const startRepair = vi.fn(async () => {
    useRuntimeStore.setState({
      repairStatus: {
        status: 'running',
        progressPercent: 15,
        step: '检查下载环境',
        message: '正在准备模型下载',
        errorMessage: null,
      },
    })
  })

  useRuntimeStore.setState({
    summary: null,
    availabilityState: 'blocked',
    startRepair,
  })

  render(<SettingsPage availabilityState="blocked" />)
  fireEvent.click(screen.getByRole('button', { name: '开始修复' }))

  await waitFor(() => {
    expect(startRepair).toHaveBeenCalled()
    expect(screen.getByText('检查下载环境')).toBeInTheDocument()
    expect(screen.getByText('正在准备模型下载')).toBeInTheDocument()
    expect(screen.getByText('15%')).toBeInTheDocument()
  })
})

it('does not repeat the same runtime failure message twice', () => {
  useRuntimeStore.setState({
    availabilityState: 'blocked',
    repairStatus: {
      status: 'failed',
      progressPercent: 0,
      step: '启动 Worker 失败',
      message: 'worker started but health endpoint did not become ready',
      errorMessage: 'worker started but health endpoint did not become ready',
    },
  })

  render(<SettingsPage availabilityState="blocked" />)

  expect(
    screen.getAllByText('worker started but health endpoint did not become ready')
  ).toHaveLength(1)
})
