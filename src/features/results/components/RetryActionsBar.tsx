export function RetryActionsBar({
  blocked,
  onRetry,
  onRetryWithTemplate,
}: {
  blocked: boolean
  onRetry: () => void
  onRetryWithTemplate: () => void
}) {
  return (
    <div className="grid gap-2">
      <button
        type="button"
        onClick={onRetry}
        disabled={blocked}
        className="rounded-xl border border-white/10 px-4 py-3 text-left disabled:opacity-50"
      >
        再生成一组
      </button>
      <button
        type="button"
        onClick={onRetryWithTemplate}
        disabled={blocked}
        className="rounded-xl border border-white/10 px-4 py-3 text-left disabled:opacity-50"
      >
        换模板再试
      </button>
    </div>
  )
}
