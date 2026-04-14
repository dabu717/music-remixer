export function SelectedResultPanel({
  variantName,
  canContinueRemix,
  onContinueRemix,
}: {
  variantName?: string
  canContinueRemix: boolean
  onContinueRemix: () => void
}) {
  if (!variantName) {
    return (
      <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-4">
        <div className="font-medium">当前选中版本</div>
        <p className="mt-3 text-sm text-[var(--fg-secondary)]">
          当前批次还在准备中。结果出来后，你可以在这里试听、导出或继续改编。
        </p>
      </section>
    )
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-4">
      <div className="font-medium">{variantName}</div>
      <div className="mt-4 rounded-xl border border-white/10 bg-[var(--bg-canvas)] p-4">
        <div className="text-sm text-[var(--fg-secondary)]">波形预览</div>
        <div className="mt-3 h-20 rounded-lg bg-[linear-gradient(90deg,#24242a_0%,#3a3a45_50%,#24242a_100%)]" />
      </div>
      <div className="mt-4 grid gap-2">
        <button type="button" className="rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-white">
          导出当前版本
        </button>
        <button type="button" className="rounded-xl border border-white/10 px-4 py-3">
          收藏当前版本
        </button>
        <button
          type="button"
          onClick={onContinueRemix}
          disabled={!canContinueRemix}
          className="rounded-xl border border-white/10 px-4 py-3 disabled:opacity-50"
        >
          基于此继续改编
        </button>
      </div>
    </section>
  )
}
