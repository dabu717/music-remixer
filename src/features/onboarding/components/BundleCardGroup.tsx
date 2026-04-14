import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../../components/ui/collapsible'
import { cn } from '../../../lib/utils'
import type { ModelBundle, ModelBundleId } from '../onboarding.types'

type BundleCardGroupProps = {
  bundles: ModelBundle[]
  selectedBundleId: ModelBundleId
  recommendedBundleId: ModelBundleId
  onSelectBundle: (bundleId: ModelBundleId) => void
}

export function BundleCardGroup({
  bundles,
  selectedBundleId,
  recommendedBundleId,
  onSelectBundle,
}: BundleCardGroupProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">模型方案</h2>
        <p className="text-sm text-[var(--fg-secondary)]">
          基于显存推荐默认档位，也可以手动切换。
        </p>
      </div>

      <div className="grid gap-3 xl:grid-cols-3">
        {bundles.map((bundle) => {
          const selected = bundle.id === selectedBundleId
          const recommended = bundle.id === recommendedBundleId

          return (
            <div
              key={bundle.id}
              className={cn(
                'rounded-2xl border p-4 text-left transition-colors',
                selected
                  ? 'border-white/50 bg-white/10'
                  : 'border-white/10 bg-[var(--bg-panel)] hover:border-white/25 hover:bg-white/5'
              )}
            >
              <button type="button" className="block w-full text-left" onClick={() => onSelectBundle(bundle.id)}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-semibold">{bundle.title}</div>
                    <div className="mt-1 text-xs text-[var(--fg-secondary)]">
                      预计空间 {formatBundleSize(bundle.estimatedSizeBytes)}
                    </div>
                  </div>
                  <div className="flex gap-2 text-[11px] font-medium">
                    {recommended ? (
                      <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-1 text-emerald-200">
                        推荐
                      </span>
                    ) : null}
                    {selected ? (
                      <span className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-white">
                        已选
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-[var(--fg-secondary)]">
                  <div>建议显存 {bundle.minVramGb} GB 以上</div>
                  <div>{describeBundle(bundle.id)}</div>
                </div>
              </button>

              <Collapsible className="mt-4 overflow-hidden rounded-xl border border-white/8 bg-black/10">
                <CollapsibleTrigger
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs font-medium text-[var(--fg-secondary)] transition-colors hover:bg-white/5 hover:text-[var(--fg-primary)]"
                >
                  <span>查看模型明细</span>
                  <span aria-hidden="true" className="text-[10px] tracking-[0.14em] text-white/45">
                    展开
                  </span>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-1 border-t border-white/8 px-3 py-2 text-xs text-[var(--fg-secondary)]">
                  <div>配置模型：{bundle.configPath}</div>
                  <div>语言模型：{bundle.lmModelPath}</div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function describeBundle(bundleId: ModelBundleId) {
  switch (bundleId) {
    case 'light':
      return '启动更快，适合 CPU 或显存较低的机器。'
    case 'standard':
      return '在速度和质量之间保持均衡，适合大多数 Apple Silicon 机器。'
    case 'high_quality':
      return '优先保留质量细节，适合高显存或高统一内存机器。'
  }
}

function formatBundleSize(bytes: number) {
  return `${(bytes / 1024 / 1024 / 1024).toFixed(0)} GB`
}
