export function SummaryCard({
  sourceSummary,
  templateSummary,
  intentSummary,
  outputMode,
  qualityTier,
}: {
  sourceSummary: string
  templateSummary: string
  intentSummary: string
  outputMode: string
  qualityTier: string
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-5">
      <h3 className="font-medium">当前创作摘要</h3>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--fg-secondary)]">素材</dt>
          <dd className="text-right">{sourceSummary}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--fg-secondary)]">模板</dt>
          <dd className="text-right">{templateSummary}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--fg-secondary)]">一句话说明</dt>
          <dd className="text-right">{intentSummary}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--fg-secondary)]">输出</dt>
          <dd className="text-right">{outputMode}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--fg-secondary)]">档位</dt>
          <dd className="text-right">{qualityTier}</dd>
        </div>
      </dl>
    </section>
  )
}
