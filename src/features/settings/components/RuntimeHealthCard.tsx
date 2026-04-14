import type { RuntimeRepairStatus } from '../../runtime/runtime.types'

export function RuntimeHealthCard({
  title,
  actionLabel,
  onAction,
  repairStatus,
}: {
  title: string
  actionLabel: string
  onAction?: () => void
  repairStatus?: RuntimeRepairStatus
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
      <div className="font-medium">{title}</div>
      {repairStatus && repairStatus.status !== 'idle' ? (
        <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="font-medium">{repairStatus.step}</div>
            <div className="text-sm text-[var(--fg-secondary)]">
              {repairStatus.progressPercent}%
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${repairStatus.progressPercent}%` }}
            />
          </div>
          <p className="text-sm text-[var(--fg-secondary)]">{repairStatus.message}</p>
          {repairStatus.errorMessage && repairStatus.errorMessage !== repairStatus.message ? (
            <p className="text-sm text-[var(--danger-fg)]">{repairStatus.errorMessage}</p>
          ) : null}
        </div>
      ) : null}
      <button
        type="button"
        onClick={onAction}
        disabled={repairStatus?.status === 'running'}
        className="mt-4 rounded-xl border border-white/10 px-4 py-3 disabled:opacity-50"
      >
        {actionLabel}
      </button>
    </div>
  )
}
