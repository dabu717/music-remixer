import { Link } from 'react-router-dom'

type BlockingSystemPanelProps = {
  title: string
  description: string
  primaryActionLabel: string
  actionHref?: string
}

export function BlockingSystemPanel(props: BlockingSystemPanelProps) {
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-8">
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      <p className="mt-3 text-sm text-[var(--fg-secondary)]">{props.description}</p>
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
