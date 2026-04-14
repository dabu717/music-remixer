export function TaskStatusCard({
  taskStatus,
  statusText,
  nextSuggestion,
}: {
  taskStatus: string
  statusText: string
  nextSuggestion: string
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-4">
      <h3 className="font-medium">当前任务状态</h3>
      <div className="mt-3 inline-flex rounded-full border border-white/10 px-2 py-1 text-xs text-[var(--fg-secondary)]">
        {taskStatus}
      </div>
      <p className="mt-3 text-sm">{statusText}</p>
      <p className="mt-2 text-xs text-[var(--fg-secondary)]">{nextSuggestion}</p>
    </section>
  )
}
