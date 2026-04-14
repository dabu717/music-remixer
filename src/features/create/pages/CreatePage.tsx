import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { EntryModeSwitch } from '../components/EntryModeSwitch'
import { GenerateButton } from '../components/GenerateButton'
import { SessionResultList } from '../components/SessionResultList'
import { StyleTemplateGrid } from '../components/StyleTemplateGrid'
import { SummaryCard } from '../components/SummaryCard'
import { TaskStatusCard } from '../components/TaskStatusCard'
import {
  findTemplateLabel,
  OUTPUT_MODES,
  QUALITY_TIERS,
} from '../create.constants'

type EntryMode = 'remix' | 'text'
type OutputMode = (typeof OUTPUT_MODES)[number]['id']
type QualityTier = (typeof QUALITY_TIERS)[number]['id']

function SegmentedChoice<T extends string>({
  title,
  value,
  options,
  onChange,
  disabledOptions,
}: {
  title: string
  value: T
  options: ReadonlyArray<{ id: T; label: string; description: string }>
  onChange: (value: T) => void
  disabledOptions?: Partial<Record<T, string>>
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-5">
      <div className="font-medium">{title}</div>
      <div className="mt-4 grid gap-3">
        {options.map((option) => {
          const disabledReason = disabledOptions?.[option.id]
          const disabled = Boolean(disabledReason)

          return (
            <button
              key={option.id}
              type="button"
              aria-label={option.label}
              disabled={disabled}
              onClick={() => onChange(option.id)}
              className={`rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                value === option.id
                  ? 'border-[var(--accent-primary)] bg-[var(--bg-panel)]'
                  : 'border-white/10 bg-[var(--bg-canvas)]'
              }`}
              title={disabledReason}
            >
              <div className="font-medium">{option.label}</div>
              <div className="mt-1 text-sm text-[var(--fg-secondary)]">{option.description}</div>
              {disabledReason ? (
                <div className="mt-2 text-xs text-[var(--fg-secondary)]">{disabledReason}</div>
              ) : null}
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function CreatePage({
  availabilityState,
  entryMode,
}: {
  availabilityState: CreationAvailabilityState
  entryMode: EntryMode
}) {
  const navigate = useNavigate()
  const isBlocked = availabilityState === 'blocked'
  const showFailure = availabilityState === 'generation_failed'
  const isLimited = availabilityState === 'limited'

  const [currentEntryMode, setCurrentEntryMode] = useState<EntryMode>(entryMode)
  const [caption, setCaption] = useState('')
  const [intentText, setIntentText] = useState('')
  const [lyrics, setLyrics] = useState('')
  const [instrumental, setInstrumental] = useState(false)
  const [duration, setDuration] = useState(30)
  const [isRunning, setIsRunning] = useState(false)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState('dreamy_pop')
  const [outputMode, setOutputMode] = useState<OutputMode>('preview')
  const [qualityTier, setQualityTier] = useState<QualityTier>('balanced')
  const [sessionResults, setSessionResults] = useState<
    Array<{ id: string; title: string; status: string; href: string }>
  >([])

  const isFormValid =
    currentEntryMode === 'text'
      ? caption.trim().length > 0
      : caption.trim().length > 0 && audioFile !== null
  const isRunnable = isFormValid && !isBlocked && availabilityState !== 'bootstrapping'

  useEffect(() => {
    setCurrentEntryMode(entryMode)
  }, [entryMode])

  useEffect(() => {
    if (isLimited) {
      if (outputMode === 'full') {
        setOutputMode('preview')
      }
      if (qualityTier === 'high') {
        setQualityTier('balanced')
      }
    }
  }, [isLimited, outputMode, qualityTier])

  const disabledReason = isBlocked
    ? '运行环境不可用'
    : currentEntryMode === 'remix' && !audioFile
      ? '请先上传音频'
      : !caption.trim()
        ? '请先填写描述'
        : undefined

  const sourceSummary = useMemo(() => {
    if (currentEntryMode === 'remix') {
      return audioFile ? `已选音频：${audioFile.name}` : '等待上传源音频'
    }

    return caption.trim() ? `文生音乐：${caption.trim()}` : '从文字开始'
  }, [audioFile, caption, currentEntryMode])

  const intentSummary = intentText.trim() || '未补充，默认按当前描述理解'
  const outputModeLabel = OUTPUT_MODES.find((item) => item.id === outputMode)?.label ?? '预览版'
  const qualityTierLabel =
    QUALITY_TIERS.find((item) => item.id === qualityTier)?.label ?? '平衡'
  const templateLabel = findTemplateLabel(selectedTemplateId)

  function buildIntentPayload() {
    return [
      `主描述：${caption.trim()}`,
      `补充意图：${intentSummary}`,
      `模板：${templateLabel}`,
      `输出模式：${outputModeLabel}`,
      `质量档位：${qualityTierLabel}`,
      instrumental ? '类型：纯音乐' : '类型：歌曲',
      lyrics.trim() ? `歌词：${lyrics.trim()}` : null,
      currentEntryMode === 'remix' && audioFile ? `源音频：${audioFile.name}` : null,
      `目标时长：${duration} 秒`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  function handleEntryModeChange(nextMode: EntryMode) {
    setCurrentEntryMode(nextMode)
    navigate(`/create?mode=${nextMode}`, { replace: true })
  }

  async function handleGenerate() {
    if (!isRunnable || isRunning) return
    setIsRunning(true)
    try {
      const { createGenerationTask } = await import('../create.api')
      const job = await createGenerationTask(currentEntryMode, selectedTemplateId, buildIntentPayload())
      const recipe = {
        sourceSummary,
        templateLabel,
        intentText: intentSummary,
        outputModeLabel,
        qualityTierLabel,
      }

      setSessionResults(
        job.variants.map((variant) => ({
          id: variant.id,
          title: variant.name,
          status: variant.failed ? '生成失败' : '已生成，可继续试听',
          href: `/results/${job.projectId}/${job.jobId}`,
        }))
      )

      navigate(`/results/${job.projectId}/${job.jobId}`, {
        state: {
          initialJob: job,
          recipe,
        },
      })
    } catch {
      // Generation failed — stay on page
      setIsRunning(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)_320px]">
      <aside className="space-y-5 rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
        <section>
          <h3 className="font-medium">创作模式</h3>
          <div className="mt-3">
            <EntryModeSwitch value={currentEntryMode} onChange={handleEntryModeChange} />
          </div>
        </section>

        <section>
          <div className="font-medium">
            {currentEntryMode === 'remix' ? '上传源音频' : '输入歌曲描述'}
          </div>
          {currentEntryMode === 'remix' ? (
            <div className="mt-3 rounded-2xl border border-dashed border-white/10 bg-[var(--bg-subtle)] p-4">
              <label
                htmlFor="audio-upload"
                className="mb-2 block text-sm text-[var(--fg-secondary)]"
              >
                源音频文件
              </label>
              <input
                id="audio-upload"
                type="file"
                accept="audio/*"
                onChange={(event) => setAudioFile(event.target.files?.[0] ?? null)}
                className="w-full text-sm file:mr-3 file:rounded-lg file:border file:border-white/10 file:bg-[var(--bg-canvas)] file:px-3 file:py-2 file:text-sm file:text-[var(--fg-primary)]"
              />
              <p className="mt-3 text-sm text-[var(--fg-secondary)]">
                {audioFile
                  ? `已导入：${audioFile.name}`
                  : '拖入你的歌曲片段或配音底稿，先确定改编方向。'}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--fg-secondary)]">
              适合 vlog、短视频、播客片头等从零写一首歌的场景。
            </p>
          )}

          <div className="mt-4">
            <label htmlFor="caption" className="mb-2 block text-sm text-[var(--fg-secondary)]">
              歌曲描述
            </label>
            <textarea
              id="caption"
              placeholder="例如：温暖的城市夜景流行，适合深夜 vlog 开场"
              rows={4}
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[var(--bg-canvas)] px-3 py-3 text-sm"
            />
          </div>
        </section>

        <section>
          <h3 className="font-medium">风格模板</h3>
          <div className="mt-3">
            <StyleTemplateGrid
              selectedTemplateId={selectedTemplateId}
              onSelect={setSelectedTemplateId}
            />
          </div>
        </section>

        <section>
          <label htmlFor="intent-text" className="mb-2 block font-medium">
            一句话说明
          </label>
          <textarea
            id="intent-text"
            placeholder="例如：节奏不要太满，副歌更有记忆点，适合生活方式内容"
            rows={3}
            value={intentText}
            onChange={(event) => setIntentText(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[var(--bg-canvas)] px-3 py-3 text-sm"
          />
        </section>

        {!instrumental ? (
          <div>
            <label htmlFor="lyrics" className="mb-2 block text-sm text-[var(--fg-secondary)]">
              歌词（可选）
            </label>
            <textarea
              id="lyrics"
              placeholder="填入歌词，或者留空让系统按描述生成"
              rows={5}
              value={lyrics}
              onChange={(event) => setLyrics(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[var(--bg-canvas)] px-3 py-3 text-sm"
            />
          </div>
        ) : null}

        <label className="flex items-center gap-2 text-sm">
          <input
            id="instrumental"
            type="checkbox"
            checked={instrumental}
            onChange={(event) => setInstrumental(event.target.checked)}
          />
          <span>纯音乐（无人声）</span>
        </label>

        <section className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-4">
          <button
            type="button"
            onClick={() => setAdvancedOpen((value) => !value)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="font-medium">高级选项</span>
            <span className="text-sm text-[var(--fg-secondary)]">
              {advancedOpen ? '收起' : '展开'}
            </span>
          </button>
          {advancedOpen ? (
            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="duration"
                  className="mb-2 block text-sm text-[var(--fg-secondary)]"
                >
                  时长：{duration} 秒
                </label>
                <input
                  id="duration"
                  type="range"
                  min={10}
                  max={300}
                  value={duration}
                  onChange={(event) => setDuration(Number(event.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--fg-secondary)]">
              默认先用推荐参数，必要时再展开设置纯音乐与时长。
            </p>
          )}
        </section>
      </aside>

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-6">
        <SummaryCard
          sourceSummary={sourceSummary}
          templateSummary={templateLabel}
          intentSummary={intentSummary}
          outputMode={outputModeLabel}
          qualityTier={qualityTierLabel}
        />

        {showFailure ? (
          <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
            <div className="font-medium">上一次生成失败了</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              你已经填写的内容仍然保留。调整描述、模板或输入素材后可以直接重试。
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleGenerate}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm"
              >
                再试一次
              </button>
              <button
                type="button"
                onClick={() => setAdvancedOpen(true)}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm"
              >
                调整后再试
              </button>
            </div>
          </div>
        ) : null}
        {isBlocked ? (
          <div className="rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
            <div className="font-medium">当前还不能生成歌曲</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              你填写的内容已经保留。本地创作所需的模型或依赖还不可用。
            </div>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="mt-4 rounded-xl border border-white/10 px-4 py-2 text-sm"
            >
              去设置里修复
            </button>
          </div>
        ) : null}
        {isLimited ? (
          <div className="rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
            <div className="font-medium">当前可以先试方向，但部分能力受限</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              完整版和高质量档位暂不可用，建议先用预览版和默认档位完成试错。
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          <SegmentedChoice
            title="输出模式"
            value={outputMode}
            options={OUTPUT_MODES}
            onChange={setOutputMode}
            disabledOptions={
              isLimited
                ? {
                    full: '当前环境先只开放预览版',
                  }
                : undefined
            }
          />
          <SegmentedChoice
            title="质量档位"
            value={qualityTier}
            options={QUALITY_TIERS}
            onChange={setQualityTier}
            disabledOptions={
              isLimited
                ? {
                    high: '当前环境先关闭高质量档位',
                  }
                : undefined
            }
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-[var(--bg-subtle)] p-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <div className="font-medium">开始生成</div>
              <p className="mt-1 text-sm text-[var(--fg-secondary)]">
                主按钮会按当前模板、说明和档位直接生成一批可试听结果。
              </p>
            </div>
          </div>
          <GenerateButton
            isRunnable={isRunnable}
            isRunning={isRunning}
            disabledReason={disabledReason}
            onGenerate={handleGenerate}
          />
        </div>
      </section>

      <aside className="space-y-4">
        <TaskStatusCard
          taskStatus={
            isRunning
              ? '生成中'
              : isBlocked
                ? '不可创作'
                : sessionResults.length > 0
                  ? '已完成'
                  : '等待开始'
          }
          statusText={
            isRunning
              ? '系统正在根据你的描述和模板生成多个版本。'
              : sessionResults.length > 0
                ? '本次会话已有结果，可以直接回看或继续改编。'
                : '当前还没有运行中的任务，先把输入准备好。'
          }
          nextSuggestion={
            isBlocked
              ? '先去设置里修复本地运行环境。'
              : sessionResults.length > 0
                ? '优先打开一个版本试听，再决定是否换模板重来。'
                : '补一句话说明后，主 CTA 会更接近最终成品方向。'
          }
        />
        <SessionResultList results={sessionResults} />
      </aside>
    </div>
  )
}
