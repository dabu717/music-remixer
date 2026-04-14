import { Link } from 'react-router-dom'
import type { RuntimeRepairStatus } from '../runtime.types'

type BlockingSystemPanelProps = {
  title: string
  description: string
  primaryActionLabel: string
  actionHref?: string
  repairStatus?: RuntimeRepairStatus
}

export function BlockingSystemPanel(props: BlockingSystemPanelProps) {
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-8">
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      <p className="mt-3 text-sm text-[var(--fg-secondary)]">{props.description}</p>
      {props.repairStatus && props.repairStatus.status !== 'idle' ? (
        <div className="mt-6 space-y-3 rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="font-medium">{props.repairStatus.step}</div>
            <div className="text-sm text-[var(--fg-secondary)]">
              {props.repairStatus.progressPercent}%
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${props.repairStatus.progressPercent}%` }}
            />
          </div>
          <p className="text-sm text-[var(--fg-secondary)]">{props.repairStatus.message}</p>
          {props.repairStatus.errorMessage &&
          props.repairStatus.errorMessage !== props.repairStatus.message ? (
            <p className="text-sm text-[var(--danger-fg)]">{props.repairStatus.errorMessage}</p>
          ) : null}
        </div>
      ) : null}
      {props.actionHref ? (
        <Link
          to={props.actionHref}
          className="mt-6 inline-block rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-white"
        >
          {props.primaryActionLabel}
        </Link>
      ) : (
        <button className="mt-6 rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-white">
          {props.primaryActionLabel}
        </button>
      )}
    </section>
  )
}
