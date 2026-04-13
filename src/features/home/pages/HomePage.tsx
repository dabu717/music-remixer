import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { RuntimeStatusBanner } from '../../runtime/components/RuntimeStatusBanner'
import { Link } from 'react-router-dom'

export function HomePage({
  availabilityState,
  recentProjects,
}: {
  availabilityState: CreationAvailabilityState
  recentProjects: Array<{ id: string; title: string }>
}) {
  return (
    <div className="space-y-8">
      {availabilityState === 'limited' ? (
        <RuntimeStatusBanner
          title="当前可以创作，但部分能力受限"
          description="你的设备或本地环境目前只支持部分模式。你仍然可以先试方向。"
        />
      ) : null}
      <section className="grid grid-cols-2 gap-6">
        <Link to="/create?mode=remix" className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-8 text-left">
          <button className="text-lg font-medium">改编一首歌</button>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">上传一段音频，AI 帮你改编成新风格</p>
        </Link>
        <Link to="/create?mode=text" className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-8 text-left">
          <button className="text-lg font-medium">从文字开始</button>
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">描述你想要的歌曲，AI 从零创作</p>
        </Link>
      </section>
      <section>
        <h2 className="text-lg font-semibold">最近项目</h2>
        {recentProjects.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--fg-secondary)]">还没有项目，从第一首开始。</p>
        ) : (
          <div className="mt-4 grid gap-4">
            {recentProjects.map((project) => (
              <div key={project.id} className="rounded-xl border border-white/10 p-4">
                {project.title}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
