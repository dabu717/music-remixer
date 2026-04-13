export function RuntimeStatusBanner({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
      <div className="font-medium">{title}</div>
      <div className="mt-1 text-sm text-[var(--fg-secondary)]">{description}</div>
    </div>
  )
}
