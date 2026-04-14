import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GenerationJob } from '../../create/create.api'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { ResultCard } from '../components/ResultCard'
import { RetryActionsBar } from '../components/RetryActionsBar'
import { SelectedResultPanel } from '../components/SelectedResultPanel'
import type { ResultRecipe } from '../results.types'

export function ResultsPage({
  availabilityState,
  job,
  recipe,
  projectId,
  jobId,
}: {
  availabilityState: CreationAvailabilityState
  job: GenerationJob | null
  recipe: ResultRecipe
  projectId?: string
  jobId?: string
}) {
  const navigate = useNavigate()
  const variants = job?.variants ?? []
  const [selectedId, setSelectedId] = useState(variants[0]?.id)
  const selected = variants.find((item) => item.id === selectedId) ?? variants[0]
  const blocked = availabilityState === 'blocked'
  const failed = job?.status === 'failed'

  return (
    <div className="grid grid-cols-[280px_1fr_320px] gap-6">
      <aside className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        <div className="font-medium">本次输入摘要</div>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-start justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">来源</dt>
            <dd className="text-right">{recipe.sourceSummary}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">模板</dt>
            <dd className="text-right">{recipe.templateLabel}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">说明</dt>
            <dd className="text-right">{recipe.intentText}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">输出模式</dt>
            <dd className="text-right">{recipe.outputModeLabel}</dd>
          </div>
          <div className="flex items-start justify-between gap-4">
            <dt className="text-[var(--fg-secondary)]">质量档位</dt>
            <dd className="text-right">{recipe.qualityTierLabel}</dd>
          </div>
        </dl>
        <div className="mt-5 border-t border-white/10 pt-5">
          <RetryActionsBar
            blocked={blocked}
            onRetry={() => navigate('/create?mode=text')}
            onRetryWithTemplate={() => navigate('/create?mode=text')}
          />
        </div>
      </aside>

      <section className="grid grid-cols-2 gap-4">
        {failed ? (
          <div className="col-span-2 rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-5">
            <div className="font-medium">本次生成失败</div>
            <p className="mt-2 text-sm text-[var(--fg-secondary)]">
              {job?.errorMessage ?? 'Worker 没有返回可用音频。你可以直接回到创作页调整描述或重试。'}
            </p>
          </div>
        ) : variants.length > 0 ? (
          variants.map((variant) => (
            <ResultCard
              key={variant.id}
              name={variant.name}
              isFailed={variant.failed}
              isSelected={variant.id === selected?.id}
              onSelect={() => setSelectedId(variant.id)}
            />
          ))
        ) : (
          <>
            <div className="rounded-2xl border border-dashed border-white/10 bg-[var(--bg-panel)] p-4">
              <div className="font-medium">正在生成这一批结果</div>
              <p className="mt-2 text-sm text-[var(--fg-secondary)]">
                {jobId ? '任务已创建，结果会出现在这里。' : '结果卡准备中。'}
              </p>
            </div>
            <div className="rounded-2xl border border-dashed border-white/10 bg-[var(--bg-panel)] p-4">
              <div className="font-medium">你可以先回看本次输入</div>
              <p className="mt-2 text-sm text-[var(--fg-secondary)]">
                配方区保留了模板、说明和输出档位，方便你马上再试。
              </p>
            </div>
          </>
        )}
      </section>

      <div className="space-y-4">
        <SelectedResultPanel
          variantName={selected?.name}
          canContinueRemix={!blocked && !!selected}
          onContinueRemix={() => navigate(`/create?mode=remix`)}
        />
        {projectId && jobId ? (
          <div className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4 text-xs text-[var(--fg-secondary)]">
            任务 {jobId.slice(0, 8)} 归属于项目 {projectId.slice(0, 8)}
          </div>
        ) : null}
      </div>
    </div>
  )
}
