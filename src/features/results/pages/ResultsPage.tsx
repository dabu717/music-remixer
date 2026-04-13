import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { ResultCard } from '../components/ResultCard'

export function ResultsPage({
  availabilityState,
  variants,
  projectId,
  jobId,
}: {
  availabilityState: CreationAvailabilityState
  variants: Array<{ id: string; name: string; failed: boolean }>
  projectId?: string
  jobId?: string
}) {
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState(variants[0]?.id)
  const selected = variants.find((item) => item.id === selectedId) ?? variants[0]
  const blocked = availabilityState === 'blocked'

  if (!variants.length) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[var(--fg-secondary)]">暂无生成结果</p>
        {projectId && jobId && (
          <p className="text-xs text-[var(--fg-secondary)]">
            任务 {jobId.slice(0, 8)} 正在处理中…
          </p>
        )}
      </div>
    )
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
          onClick={() => navigate(`/create?mode=remix`)}
          className="mt-4 rounded-xl border border-white/10 px-4 py-3 disabled:opacity-50"
        >
          基于此继续改编
        </button>
      </aside>
    </div>
  )
}
