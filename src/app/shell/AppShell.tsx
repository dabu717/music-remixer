import { Outlet, Link, useLocation } from 'react-router-dom'
import { BlockingSystemPanel } from '../../features/runtime/components/BlockingSystemPanel'
import type { CreationAvailabilityState } from '../../features/runtime/runtime.types'

export function AppShell({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const location = useLocation()
  const isBlocked = availabilityState === 'bootstrapping' || availabilityState === 'blocked'
  const isSettingsRoute = location.pathname === '/settings'

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--fg-primary)]">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <Link to="/" className="text-lg font-semibold">Local Music Remixer</Link>
        <nav className="flex items-center gap-4">
          <Link to="/library" className="rounded-md border border-white/10 px-3 py-2 text-sm">资料库</Link>
          <Link to="/settings" className="rounded-md border border-white/10 px-3 py-2 text-sm">设置</Link>
        </nav>
      </header>
      <main className="p-6">
        {isBlocked && !isSettingsRoute ? (
          <BlockingSystemPanel
            title="当前还不能开始创作"
            description="本地创作所需的模型或依赖还不可用。修复完成后，你就可以正常生成歌曲。"
            primaryActionLabel="前往设置"
            actionHref="/settings"
          />
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  )
}
