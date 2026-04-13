import { useState } from 'react'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { ResultCard } from '../components/ResultCard'

export function ResultsPage({
  availabilityState,
  variants,
}: {
  availabilityState: CreationAvailabilityState
  variants: Array<{ id: string; name: string; failed: boolean }>
}) {
  const [selectedId, setSelectedId] = useState(variants[0]?.id)
  const selected = variants.find((item) => item.id === selectedId) ?? variants[0]
  const blocked = availabilityState === 'blocked'

  if (!variants.length) {
    return <p className="text-sm text-[var(--fg-secondary)]">暂无生成结果</p>
  }

  return (
    <div className="grid grid-cols-[280px_1fr_320px] gap-6">
      <aside className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        本次生成摘要
      </aside>
      <section className="grid grid-cols-2 gap-4">
        {variants.map((variant) => (
          <ResultCard
            key={variant.id}
            name={variant.name}
            isSelected={variant.id === selected?.id}
            onSelect={() => setSelectedId(variant.id)}
          />
        ))}
      </section>
      <aside className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        <div className="font-medium">{selected?.name}</div>
        <button
          disabled={blocked}
          className="mt-4 rounded-xl border border-white/10 px-4 py-3 disabled:opacity-50"
        >
          基于此继续改编
        </button>
      </aside>
    </div>
  )
}
