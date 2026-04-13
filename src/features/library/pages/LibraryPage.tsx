export function LibraryPage({
  items,
}: {
  items: Array<{ id: string; type: 'project' | 'result'; title: string }>
}) {
  if (items.length === 0) {
    return <p className="text-sm text-[var(--fg-secondary)]">还没有保存的项目</p>
  }

  return (
    <div className="grid gap-4">
      {items.map((item) => (
        <div key={item.id} className="rounded-xl border border-white/10 bg-[var(--bg-panel)] p-4">
          {item.title}
        </div>
      ))}
    </div>
  )
}
