import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CreationAvailabilityState } from '../../runtime/runtime.types'
import { GenerateButton } from '../components/GenerateButton'

export function CreatePage({
  availabilityState,
  entryMode,
}: {
  availabilityState: CreationAvailabilityState
  entryMode: 'remix' | 'text'
}) {
  const navigate = useNavigate()
  const isBlocked = availabilityState === 'blocked'
  const showFailure = availabilityState === 'generation_failed'

  const [caption, setCaption] = useState('')
  const [lyrics, setLyrics] = useState('')
  const [instrumental, setInstrumental] = useState(false)
  const [duration, setDuration] = useState(30)
  const [isRunning, setIsRunning] = useState(false)
  const [audioFile, setAudioFile] = useState<File | null>(null)

  const isFormValid =
    entryMode === 'text'
      ? caption.trim().length > 0
      : caption.trim().length > 0 && audioFile !== null
  const isRunnable = isFormValid && !isBlocked && availabilityState !== 'bootstrapping'

  const disabledReason = isBlocked
    ? '运行环境不可用'
    : entryMode === 'remix' && !audioFile
      ? '请先上传音频'
      : !caption.trim()
        ? '请先填写描述'
        : undefined

  async function handleGenerate() {
    if (!isRunnable || isRunning) return
    setIsRunning(true)
    try {
      const { createGenerationTask } = await import('../create.api')
      const job = await createGenerationTask(entryMode, caption, `${caption}\n${lyrics}`)
      navigate(`/results/${job.projectId}/${job.jobId}`)
    } catch {
      // Generation failed — stay on page
      setIsRunning(false)
    }
  }

  return (
    <div className="grid grid-cols-[320px_1fr_320px] gap-6">
      <aside className="space-y-4 rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        <h3 className="font-medium">{entryMode === 'remix' ? '上传音频' : '输入描述'}</h3>
        {entryMode === 'remix' && (
          <div>
            <label htmlFor="audio-upload" className="mb-1 block text-sm text-[var(--fg-secondary)]">
              源音频文件
            </label>
            <input
              id="audio-upload"
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm file:mr-3 file:rounded-lg file:border file:border-white/10 file:bg-[var(--bg-canvas)] file:px-3 file:py-2 file:text-sm file:text-[var(--fg-primary)]"
            />
            {audioFile && (
              <p className="mt-1 text-xs text-[var(--fg-secondary)]">{audioFile.name}</p>
            )}
          </div>
        )}
        <div>
          <label htmlFor="caption" className="mb-1 block text-sm text-[var(--fg-secondary)]">
            歌曲描述
          </label>
          <input
            id="caption"
            type="text"
            placeholder="例如：一首温暖的民谣"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-[var(--bg-canvas)] px-3 py-2 text-sm"
          />
        </div>
        {!instrumental && (
          <div>
            <label htmlFor="lyrics" className="mb-1 block text-sm text-[var(--fg-secondary)]">
              歌词（可选）
            </label>
            <textarea
              id="lyrics"
              placeholder="填入歌词或留空让 AI 生成"
              rows={5}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[var(--bg-canvas)] px-3 py-2 text-sm"
            />
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            id="instrumental"
            type="checkbox"
            checked={instrumental}
            onChange={(e) => setInstrumental(e.target.checked)}
          />
          <label htmlFor="instrumental" className="text-sm">
            纯音乐（无人声）
          </label>
        </div>
        <div>
          <label htmlFor="duration" className="mb-1 block text-sm text-[var(--fg-secondary)]">
            时长：{duration}秒
          </label>
          <input
            id="duration"
            type="range"
            min={10}
            max={300}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </aside>
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-6">
        {showFailure ? (
          <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
            <div className="font-medium">上一次生成失败了</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              你已经填写的内容仍然保留。调整描述、模板或输入素材后可以直接重试。
            </div>
          </div>
        ) : null}
        {isBlocked ? (
          <div className="rounded-xl border border-white/10 bg-[var(--bg-subtle)] p-4">
            <div className="font-medium">当前还不能生成歌曲</div>
            <div className="mt-1 text-sm text-[var(--fg-secondary)]">
              你填写的内容已经保留。本地创作所需的模型或依赖还不可用。
            </div>
          </div>
        ) : null}
        <GenerateButton
          isRunnable={isRunnable}
          isRunning={isRunning}
          disabledReason={disabledReason}
          onGenerate={handleGenerate}
        />
      </section>
      <aside className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
        <h3 className="font-medium">当前任务状态</h3>
        {isRunning ? (
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">正在生成中…</p>
        ) : (
          <p className="mt-2 text-sm text-[var(--fg-secondary)]">暂无运行中的任务</p>
        )}
      </aside>
    </div>
  )
}
