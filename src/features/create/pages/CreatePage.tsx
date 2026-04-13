import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { GenerateButton } from '../components/GenerateButton'

export function CreatePage({
  availabilityState,
  entryMode,
}: {
  availabilityState: CreationAvailabilityState
  entryMode: 'remix' | 'text'
}) {
  const isBlocked = availabilityState === 'blocked'
  const showFailure = availabilityState === 'generation_failed'

  return (
    <div className="grid grid-cols-[320px_1fr_320px] gap-6">
      <aside className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        {entryMode === 'remix' ? '上传音频' : '输入描述'}
      </aside>
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-6">
        {showFailure ? (
          <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
            <div className="font-medium">上一次生成失败了</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              你已经填写的内容仍然保留。调整描述、模板或输入素材后可以直接重试。
            </div>
          </div>
        ) : null}
        {isBlocked ? (
          <div className="rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
            <div className="font-medium">当前还不能生成歌曲</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              你填写的内容已经保留。本地创作所需的模型或依赖还不可用。
            </div>
          </div>
        ) : null}
        <GenerateButton
          isRunnable={false}
          isRunning={false}
          disabledReason="请先完成输入"
        />
      </section>
      <aside className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">当前任务状态</aside>
    </div>
  )
}
