import { RadioGroup, RadioGroupItem } from '../../../components/ui/radio-group'
import { cn } from '../../../lib/utils'
import type { DownloadSource } from '../onboarding.types'

const OPTIONS: Array<{
  id: DownloadSource
  title: string
  description: string
  detail: string
  recommended?: boolean
}> = [
  {
    id: 'modelscope',
    title: 'ModelScope',
    description: '国内网络优先，初始化和后续修复通常更稳定。',
    detail: '适合直接从国内镜像源下载 ACE-Step 1.5 XL 模型。',
    recommended: true,
  },
  {
    id: 'huggingface',
    title: 'Hugging Face',
    description: '官方源，适合已稳定访问 Hugging Face 的环境。',
    detail: '如果你已经配置好代理或镜像，可以切换到这个源。',
  },
]

export function DownloadSourceSelector({
  selectedDownloadSource,
  onSelectDownloadSource,
}: {
  selectedDownloadSource: DownloadSource
  onSelectDownloadSource: (downloadSource: DownloadSource) => void
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">下载源</h2>
        <p className="text-sm text-[var(--fg-secondary)]">
          模型下载和后续环境修复都会沿用这里的选择，你可以随时切换。
        </p>
      </div>

      <RadioGroup
        value={selectedDownloadSource}
        onValueChange={(value) => onSelectDownloadSource(value as DownloadSource)}
        className="grid gap-3"
      >
        {OPTIONS.map((option) => {
          const selected = option.id === selectedDownloadSource

          return (
            <label
              key={option.id}
              htmlFor={`download-source-${option.id}`}
              className={cn(
                'flex cursor-pointer items-start justify-between gap-4 rounded-2xl border p-4 transition-colors',
                selected
                  ? 'border-white/50 bg-white/10'
                  : 'border-white/10 bg-[var(--bg-panel)] hover:border-white/25 hover:bg-white/5'
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold">{option.title}</span>
                  {option.recommended ? (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                      推荐
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-[var(--fg-secondary)]">{option.description}</p>
                <p className="text-xs text-[var(--fg-secondary)]">{option.detail}</p>
              </div>
              <RadioGroupItem id={`download-source-${option.id}`} value={option.id} />
            </label>
          )
        })}
      </RadioGroup>
    </div>
  )
}
