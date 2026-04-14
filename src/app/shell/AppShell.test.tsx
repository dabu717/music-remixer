import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppShell } from './AppShell'
import { useRuntimeStore } from '../../features/runtime/runtime.store'

describe('AppShell', () => {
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
  })

  it('shows the blocking panel when availability is blocked', () => {
    render(
      <MemoryRouter>
        <AppShell availabilityState="blocked" />
      </MemoryRouter>
    )

    expect(screen.getByText('当前还不能开始创作')).toBeInTheDocument()
  })

  it('renders outlet content when availability is ready', () => {
    render(
      <MemoryRouter>
        <AppShell availabilityState="ready_local" />
      </MemoryRouter>
    )

    expect(screen.queryByText('当前还不能开始创作')).not.toBeInTheDocument()
  })

  it('allows settings page access even when blocked', () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppShell availabilityState="blocked" />
      </MemoryRouter>
    )

    expect(screen.queryByText('当前还不能开始创作')).not.toBeInTheDocument()
  })

  it('shows initialization progress when the app is bootstrapping', () => {
    useRuntimeStore.setState({
      repairStatus: {
        status: 'running',
        progressPercent: 42,
        step: '下载默认模型',
        message: '正在同步模型文件。',
        errorMessage: null,
      },
    })

    render(
      <MemoryRouter>
        <AppShell availabilityState="bootstrapping" />
      </MemoryRouter>
    )

    expect(screen.getByText('下载默认模型')).toBeInTheDocument()
    expect(screen.getByText('42%')).toBeInTheDocument()
  })
})
