export function EntryModeSwitch({
  value,
  onChange,
}: {
  value: 'remix' | 'text'
  onChange: (value: 'remix' | 'text') => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        aria-label="改编一首歌"
        onClick={() => onChange('remix')}
        className={`rounded-xl border px-3 py-2 text-sm ${value === 'remix' ? 'border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--fg-primary)]' : 'border-white/10 text-[var(--fg-secondary)]'}`}
      >
        改编一首歌
      </button>
      <button
        type="button"
        aria-label="从文字开始"
        onClick={() => onChange('text')}
        className={`rounded-xl border px-3 py-2 text-sm ${value === 'text' ? 'border-[var(--accent-primary)] bg-[var(--bg-subtle)] text-[var(--fg-primary)]' : 'border-white/10 text-[var(--fg-secondary)]'}`}
      >
        从文字开始
      </button>
    </div>
  )
}
