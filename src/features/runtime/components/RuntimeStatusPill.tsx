import type { CreationAvailabilityState } from '../runtime.types'

function getStatusLabel(state: CreationAvailabilityState) {
  switch (state) {
    case 'bootstrapping':
      return '系统准备中'
    case 'blocked':
      return '当前不可创作'
    case 'limited':
      return '能力受限'
    case 'ready_cloud_optional':
      return '本地可用，可启用云增强'
    case 'generation_failed':
      return '上次任务失败'
    default:
      return '本地创作可用'
  }
}

export function RuntimeStatusPill({
  availabilityState,
}: {
  availabilityState: CreationAvailabilityState
}) {
  return (
    <div className="inline-flex rounded-full border border-white/10 bg-[var(--bg-subtle)] px-3 py-1 text-xs text-[var(--fg-secondary)]">
      {getStatusLabel(availabilityState)}
    </div>
  )
}
