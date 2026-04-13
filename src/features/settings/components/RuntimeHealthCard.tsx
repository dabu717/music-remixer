export function RuntimeHealthCard({
  title,
  actionLabel,
}: {
  title: string
  actionLabel: string
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
      <div className="font-medium">{title}</div>
      <button className="mt-4 rounded-xl border border-white/10 px-4 py-3">{actionLabel}</button>
    </div>
  )
}
