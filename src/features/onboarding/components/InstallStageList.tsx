import { cn } from '../../../lib/utils'
import type { OnboardingProgress } from '../onboarding.types'

const STAGES: Array<{
  id: OnboardingProgress['stage']
  title: string
  description: string
}> = [
  {
    id: 'create_directories',
    title: '创建目录结构',
    description: '建立根目录、模型、资料库、缓存和日志目录。',
  },
  {
    id: 'sync_python',
    title: '同步 Python 环境',
    description: '准备 worker 的虚拟环境和依赖锁文件。',
  },
  {
    id: 'install_dependencies',
    title: '安装 ACE-Step 依赖',
    description: '拉起官方推理依赖，准备本地运行时。',
  },
  {
    id: 'download_models',
    title: '下载模型方案',
    description: '下载当前选定的配置模型和语言模型。',
  },
  {
    id: 'init_database',
    title: '初始化本地数据库',
    description: '创建歌曲资料库和元数据入口。',
  },
  {
    id: 'validate_runtime',
    title: '校验运行环境',
    description: '确认目录和运行时状态都可以正常使用。',
  },
]

type InstallStageListProps = {
  currentStage: OnboardingProgress['stage']
}

export function InstallStageList({ currentStage }: InstallStageListProps) {
  const currentIndex = STAGES.findIndex((stage) => stage.id === currentStage)

  return (
    <div className="grid gap-3">
      {STAGES.map((stage, index) => {
        const status =
          index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'pending'

        return (
          <div
            key={stage.id}
            className={cn(
              'rounded-2xl border px-4 py-4 transition-colors',
              status === 'done' && 'border-emerald-400/20 bg-emerald-400/10',
              status === 'current' && 'border-white/30 bg-white/8',
              status === 'pending' && 'border-white/10 bg-[var(--bg-panel)]'
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="font-medium">{stage.title}</div>
              <div
                className={cn(
                  'rounded-full px-2 py-1 text-[11px] font-medium',
                  status === 'done' && 'bg-emerald-400/15 text-emerald-200',
                  status === 'current' && 'bg-white/10 text-white',
                  status === 'pending' && 'bg-white/5 text-[var(--fg-secondary)]'
                )}
              >
                {status === 'done' ? '完成' : status === 'current' ? '进行中' : '等待中'}
              </div>
            </div>
            <div className="mt-2 text-sm text-[var(--fg-secondary)]">{stage.description}</div>
          </div>
        )
      })}
    </div>
  )
}
