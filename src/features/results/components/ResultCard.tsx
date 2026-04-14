export function ResultCard({
  name,
  isSelected,
  isFailed,
  onSelect,
}: {
  name: string
  isSelected: boolean
  isFailed?: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={`rounded-2xl border bg-[var(--bg-panel)] p-4 text-left ${isSelected ? 'border-[var(--accent-primary)]' : 'border-white/10'}`}
    >
      <div className="flex items-center justify-between">
        <div className="font-medium">{name}</div>
        <span className="text-xs text-[var(--fg-secondary)]">{isFailed ? '失败' : '可试听'}</span>
      </div>
      <div className="mt-3 h-14 rounded-lg bg-[linear-gradient(90deg,#24242a_0%,#3a3a45_50%,#24242a_100%)]" />
      <div className="mt-3 flex items-center justify-between text-xs text-[var(--fg-secondary)]">
        <span>播放 / 对比 / 导出</span>
        <span>{isSelected ? '当前选中' : '点击查看'}</span>
      </div>
    </button>
  )
}
