import { describe, expect, it, vi } from 'vitest'
import { createRuntimeStore } from './runtime.store'
import type { RuntimeRepairStatus, RuntimeSummary } from './runtime.types'

function makeSummary(overrides: Partial<RuntimeSummary>): RuntimeSummary {
  return {
    runtimeStatus: 'ready',
    hasDefaultModel: true,
    hasAudioDeps: true,
    hasDiskCapacity: true,
    deviceEligible: true,
    cloudFallbackAvailable: false,
    hasPython: true,
    hasUv: true,
    ...overrides,
  }
}

describe('runtime.store', () => {
  it('maps backend runtime summary into blocked state', async () => {
    const store = createRuntimeStore(() =>
      Promise.resolve(
        makeSummary({ runtimeStatus: 'error', hasDefaultModel: false, hasAudioDeps: false })
      )
    )

    await store.getState().refresh()
    expect(store.getState().availabilityState).toBe('blocked')
  })

  it('maps ready summary into ready_local state', async () => {
    const store = createRuntimeStore(() =>
      Promise.resolve(makeSummary({}))
    )

    await store.getState().refresh()
    expect(store.getState().availabilityState).toBe('ready_local')
  })

  it('does not auto-start runtime repair during refresh', async () => {
    const startRepair = vi.fn(() =>
      Promise.resolve({
        status: 'running',
        progressPercent: 8,
        step: '准备初始化环境',
        message: '正在创建 Python 运行时。',
        errorMessage: null,
      } satisfies RuntimeRepairStatus)
    )
    const store = createRuntimeStore(
      () =>
        Promise.resolve(
          makeSummary({
            runtimeStatus: 'ready_to_download',
            hasDefaultModel: false,
            hasAudioDeps: false,
          })
        ),
      {
        startRepair,
      }
    )

    await store.getState().refresh()

    expect(startRepair).not.toHaveBeenCalled()
    expect(store.getState().repairStatus.status).toBe('idle')
  })

  it('tracks repair progress after starting a repair task', async () => {
    const startRepair = vi.fn(() =>
      Promise.resolve({
        status: 'running',
        progressPercent: 15,
        step: '检查下载环境',
        message: '正在准备模型下载',
        errorMessage: null,
      } satisfies RuntimeRepairStatus)
    )
    const fetchRepairStatus = vi.fn(() =>
      Promise.resolve({
        status: 'succeeded',
        progressPercent: 100,
        step: '模型已就绪',
        message: '默认模型已经准备完成',
        errorMessage: null,
      } satisfies RuntimeRepairStatus)
    )
    const store = createRuntimeStore(
      () => Promise.resolve(makeSummary({ hasDefaultModel: false, runtimeStatus: 'ready_to_download' })),
      {
        startRepair,
        fetchRepairStatus,
      }
    )

    await store.getState().startRepair()
    expect(store.getState().repairStatus.progressPercent).toBe(15)
    expect(store.getState().repairStatus.step).toBe('检查下载环境')

    await store.getState().syncRepairStatus()
    expect(store.getState().repairStatus.status).toBe('succeeded')
    expect(fetchRepairStatus).toHaveBeenCalled()
  })
})
