export function ResultCard({
  name,
  isSelected,
  onSelect,
}: {
  name: string
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={`rounded-2xl border p-4 text-left ${isSelected ? 'border-[var(--accent-primary)]' : 'border-white/10'}`}
    >
      {name}
    </button>
  )
}
