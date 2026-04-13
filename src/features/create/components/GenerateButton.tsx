export function GenerateButton({
  isRunnable,
  isRunning,
  disabledReason,
}: {
  isRunnable: boolean
  isRunning: boolean
  disabledReason?: string
}) {
  return (
    <button
      aria-label="生成"
      disabled={!isRunnable || isRunning}
      title={disabledReason}
      className="rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-white disabled:opacity-50"
    >
      {isRunning ? '正在生成' : '生成'}
    </button>
  )
}
