import { cn } from '../../../lib/utils'
import type { DiskCandidate } from '../onboarding.types'

type DiskSelectorProps = {
  disks: DiskCandidate[]
  selectedDiskId: string
  onSelectDisk: (diskId: string) => void
}

export function DiskSelector({ disks, selectedDiskId, onSelectDisk }: DiskSelectorProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">安装磁盘</h2>
        <p className="text-sm text-[var(--fg-secondary)]">
          默认优先可用空间最大的磁盘，你也可以改成别的可写位置。
        </p>
      </div>

      <div className="grid gap-3">
        {disks.map((disk) => {
          const selected = disk.id === selectedDiskId

          return (
            <button
              key={disk.id}
              type="button"
              className={cn(
                'flex items-center justify-between rounded-2xl border p-4 text-left transition-colors',
                selected
                  ? 'border-white/50 bg-white/10'
                  : 'border-white/10 bg-[var(--bg-panel)] hover:border-white/25 hover:bg-white/5',
                !disk.writable && 'cursor-not-allowed opacity-60'
              )}
              disabled={!disk.writable}
              onClick={() => onSelectDisk(disk.id)}
            >
              <div>
                <div className="font-medium">{disk.name}</div>
                <div className="mt-1 text-sm text-[var(--fg-secondary)]">{disk.mountPoint}</div>
              </div>
              <div className="text-right text-sm text-[var(--fg-secondary)]">
                <div>{formatDiskSize(disk.freeBytes)} 可用</div>
                <div>{disk.writable ? '可写' : '只读'}</div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function formatDiskSize(bytes: number) {
  return `${(bytes / 1024 / 1024 / 1024).toFixed(0)} GB`
}
