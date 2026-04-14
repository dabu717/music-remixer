import { Link } from 'react-router-dom'

export function SessionResultList({
  results,
}: {
  results: Array<{ id: string; title: string; status: string; href: string }>
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-4">
      <h3 className="font-medium">本次会话结果</h3>
      {results.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          生成完成后，这里会出现你刚刚尝试过的版本与快捷打开入口。
        </p>
      ) : (
        <div className="mt-3 grid gap-3">
          {results.map((result) => (
            <Link
              key={result.id}
              to={result.href}
              className="rounded-xl border border-white/10 bg-[var(--bg-canvas)] p-3"
            >
              <div className="font-medium">{result.title}</div>
              <div className="mt-1 text-xs text-[var(--fg-secondary)]">{result.status}</div>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
