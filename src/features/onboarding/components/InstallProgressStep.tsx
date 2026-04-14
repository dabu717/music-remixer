import { Progress } from '../../../components/ui/progress'
import { InstallStageList } from './InstallStageList'
import type { InstallPlan, OnboardingProgress } from '../onboarding.types'

type InstallProgressStepProps = {
  installPlan: InstallPlan
  progress: OnboardingProgress
}

export function InstallProgressStep({ installPlan, progress }: InstallProgressStepProps) {
  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">正在安装本地创作环境</h1>
          <div className="text-sm font-medium text-[var(--fg-secondary)]">
            {progress.progressPercent}%
          </div>
        </div>
        <Progress value={progress.progressPercent} />
        <p className="text-sm text-[var(--fg-secondary)]">{progress.message}</p>
        {progress.errorMessage ? (
          <div className="rounded-xl border border-[var(--danger-border)]/40 bg-[var(--danger-bg)]/40 px-4 py-3 text-sm text-[var(--danger-fg)]">
            {progress.errorMessage}
          </div>
        ) : null}
      </div>

      <InstallStageList currentStage={progress.stage} />

      <div className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5 text-sm">
        <div className="text-xs uppercase tracking-[0.18em] text-[var(--fg-secondary)]">
          安装位置
        </div>
        <div className="mt-2 break-all">{installPlan.rootPath}</div>
      </div>
    </section>
  )
}
