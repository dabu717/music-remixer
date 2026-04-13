import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { RuntimeHealthCard } from '../components/RuntimeHealthCard'

export function SettingsPage({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  return (
    <div className="space-y-6">
      {availabilityState === 'blocked' ? (
        <RuntimeHealthCard title="先修复创作环境" actionLabel="开始修复" />
      ) : null}
      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">运行模式</h3>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">运行时与模型</h3>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">存储与缓存</h3>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <h3 className="font-medium">风险与来源声明</h3>
      </section>
    </div>
  )
}
