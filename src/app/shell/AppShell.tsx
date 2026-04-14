import { useEffect } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import { BlockingSystemPanel } from '../../features/runtime/components/BlockingSystemPanel'
import { RuntimeStatusPill } from '../../features/runtime/components/RuntimeStatusPill'
import type { CreationAvailabilityState } from '../../features/runtime/runtime.types'
import { useRuntimeStore } from '../../features/runtime/runtime.store'

export function AppShell({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  const location = useLocation()
  const repairStatus = useRuntimeStore((state) => state.repairStatus)
  const syncRepairStatus = useRuntimeStore((state) => state.syncRepairStatus)
  const isBlocked = availabilityState === 'bootstrapping' || availabilityState === 'blocked'
  const isSettingsRoute = location.pathname === '/settings'
  const currentModeLabel =
    location.pathname.startsWith('/create')
      ? '正在创作'
      : location.pathname.startsWith('/results')
        ? '查看结果'
        : location.pathname.startsWith('/library')
          ? '本地资料库'
          : location.pathname.startsWith('/settings')
            ? '系统设置'
            : '开始创作'

  useEffect(() => {
    if (repairStatus.status !== 'running') {
      return undefined
    }

    const timer = window.setInterval(() => {
      void syncRepairStatus()
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [repairStatus.status, syncRepairStatus])

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--fg-primary)]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-white/10 px-6 py-4">
        <Link to="/" className="text-lg font-semibold">Local Music Remixer</Link>
        <div className="flex items-center gap-3 justify-self-center">
          <RuntimeStatusPill availabilityState={availabilityState} />
          <div className="text-sm text-[var(--fg-secondary)]">{currentModeLabel}</div>
        </div>
        <nav className="flex items-center gap-4 justify-self-end">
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
            repairStatus={availabilityState === 'bootstrapping' ? repairStatus : undefined}
          />
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  )
}
