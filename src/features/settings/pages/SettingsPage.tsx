import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { useRuntimeStore } from '../../runtime/runtime.store'
import { useOnboardingStore } from '../../onboarding/onboarding.store'
import { RuntimeHealthCard } from '../components/RuntimeHealthCard'

export function SettingsPage({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const summary = useRuntimeStore((state) => state.summary)
  const repairStatus = useRuntimeStore((state) => state.repairStatus)
  const startRepair = useRuntimeStore((state) => state.startRepair)
  const onboardingConfig = useOnboardingStore((state) => state.config)

  const shouldShowRepairCard =
    availabilityState === 'blocked' || repairStatus.status === 'running' || repairStatus.status === 'failed'

  return (
    <div className="space-y-6">
      {shouldShowRepairCard ? (
        <RuntimeHealthCard
          title="先修复创作环境"
          actionLabel={repairStatus.status === 'running' ? '修复中…' : '开始修复'}
          onAction={() => void startRepair()}
          repairStatus={repairStatus}
        />
      ) : null}
      {availabilityState === 'limited' ? (
        <div className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-5">
          <div className="font-medium">当前能力受限，但仍可开始创作</div>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">
            某些档位或模式可能暂时不可用。你仍然可以优先完成预览和方向验证。
          </p>
        </div>
      ) : null}

      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">运行模式</h3>
        <div className="mt-4 rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
          <div className="font-medium">本地优先</div>
          <p className="mt-1 text-sm text-[var(--fg-secondary)]">
            默认优先使用本地推理，保证隐私和低门槛；算力不足时再提示是否启用云增强。
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">运行时与模型</h3>
        <dl className="mt-4 grid gap-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">默认模型状态</dt>
            <dd>{summary?.hasDefaultModel ? '已就绪' : '尚未检测到'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">Python 运行时</dt>
            <dd>{summary?.hasPython ? '可用' : '待准备'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">uv 环境管理</dt>
            <dd>{summary?.hasUv ? '可用' : '待准备'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">音频依赖</dt>
            <dd>{summary?.hasAudioDeps ? '完整' : '缺失'}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">当前创作可用性</dt>
            <dd>{availabilityState}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">存储与缓存</h3>
        <dl className="mt-4 grid gap-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">缓存位置</dt>
            <dd className="text-right">
              {onboardingConfig?.cachePath ?? '默认应用目录 / cache'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">结果存储位置</dt>
            <dd className="text-right">
              {onboardingConfig?.libraryPath ?? '默认应用目录 / library'}
            </dd>
          </div>
        </dl>
        <button className="mt-4 rounded-xl border border-white/10 px-4 py-3">清理缓存</button>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">风险与来源声明</h3>
        <div className="mt-4 space-y-3 text-sm">
          <div>
            <div className="font-medium">默认来源声明</div>
            <p className="mt-1 text-[var(--fg-secondary)]">
              本作品基于用户提供素材与 AI 生成流程完成，请在公开发布前确认来源和使用边界。
            </p>
          </div>
          <label className="flex items-start gap-2 text-[var(--fg-secondary)]">
            <input type="checkbox" defaultChecked />
            <span>导出前显示一次风险提醒与来源声明确认</span>
          </label>
        </div>
      </section>
    </div>
  )
}
