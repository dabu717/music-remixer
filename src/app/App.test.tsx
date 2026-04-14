import { render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import App from './App'

const onboardingState = {
  resolved: false,
  completed: false,
  entryPath: '/onboarding',
  refresh: vi.fn(),
}

const runtimeState = {
  availabilityState: 'ready_local',
  refresh: vi.fn(),
  repairStatus: {
    status: 'idle',
    progressPercent: 0,
    step: '未开始修复',
    message: '还没有发起环境修复。',
    errorMessage: null,
  },
  syncRepairStatus: vi.fn(),
}

vi.mock('../features/onboarding/onboarding.store', () => ({
  useOnboardingStore: (selector?: (state: typeof onboardingState) => unknown) => {
    return selector ? selector(onboardingState) : onboardingState
  },
}))

vi.mock('../features/runtime/runtime.store', () => ({
  useRuntimeStore: (selector?: (state: typeof runtimeState) => unknown) => {
    return selector ? selector(runtimeState) : runtimeState
  },
}))

describe('App', () => {
  beforeEach(() => {
    onboardingState.resolved = false
    onboardingState.completed = false
    onboardingState.entryPath = '/onboarding'
    onboardingState.refresh = vi.fn()
    runtimeState.availabilityState = 'ready_local'
    runtimeState.refresh = vi.fn()
    runtimeState.syncRepairStatus = vi.fn()
    runtimeState.repairStatus = {
      status: 'idle',
      progressPercent: 0,
      step: '未开始修复',
      message: '还没有发起环境修复。',
      errorMessage: null,
    }
  })

  it('renders the product title and settings entry', () => {
    onboardingState.resolved = true
    onboardingState.completed = true
    onboardingState.entryPath = '/'

    render(<App />)

    expect(screen.getByText('Local Music Remixer')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '设置' })).toBeInTheDocument()
    expect(onboardingState.refresh).toHaveBeenCalledTimes(1)
  })

  it('does not refresh runtime when onboarding is unresolved', () => {
    render(<App />)

    expect(runtimeState.refresh).not.toHaveBeenCalled()
  })

  it('does not refresh runtime when onboarding is incomplete', () => {
    onboardingState.resolved = true
    onboardingState.completed = false

    render(<App />)

    expect(runtimeState.refresh).not.toHaveBeenCalled()
  })

  it('refreshes runtime when onboarding is resolved and completed', () => {
    onboardingState.resolved = true
    onboardingState.completed = true

    render(<App />)

    expect(runtimeState.refresh).toHaveBeenCalledTimes(1)
  })
})
