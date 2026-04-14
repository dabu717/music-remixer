import { Button } from '../../../components/ui/button'
import { InstallPlanStep } from '../components/InstallPlanStep'
import { InstallProgressStep } from '../components/InstallProgressStep'
import { MachineSummaryStep } from '../components/MachineSummaryStep'
import type { DownloadSource, ModelBundleId, OnboardingSnapshot } from '../onboarding.types'

export function OnboardingPage({
  snapshot,
  errorMessage,
  onRetry,
  onContinue,
  onRescan,
  onBack,
  onStartInstall,
  onSelectBundle,
  onSelectDownloadSource,
  onSelectDisk,
  onBrowseDirectory,
  isBrowsingDirectory,
}: {
  snapshot?: OnboardingSnapshot
  errorMessage?: string | null
  onRetry?: () => void
  onContinue?: () => void
  onRescan?: () => void
  onBack?: () => void
  onStartInstall?: () => void
  onSelectBundle?: (bundleId: ModelBundleId) => void
  onSelectDownloadSource?: (downloadSource: DownloadSource) => void
  onSelectDisk?: (diskId: string) => void
  onBrowseDirectory?: () => void | Promise<void>
  isBrowsingDirectory?: boolean
}) {
  if (snapshot?.phase === 'reviewing_machine' && snapshot.inspection) {
    return (
      <OnboardingScreenFrame>
        <MachineSummaryStep
          inspection={snapshot.inspection}
          bundles={snapshot.bundles}
          onContinue={onContinue ?? (() => {})}
          onRescan={onRescan ?? (() => {})}
        />
      </OnboardingScreenFrame>
    )
  }

  if (snapshot?.phase === 'configuring_install' && snapshot.inspection && snapshot.installPlan) {
    return (
      <OnboardingScreenFrame>
        <InstallPlanStep
          inspection={snapshot.inspection}
          bundles={snapshot.bundles}
          installPlan={snapshot.installPlan}
          selectedBundleId={snapshot.installPlan.bundleId}
          selectedDownloadSource={snapshot.installPlan.downloadSource}
          isBrowsingDirectory={isBrowsingDirectory}
          onSelectBundle={onSelectBundle ?? (() => {})}
          onSelectDownloadSource={onSelectDownloadSource ?? (() => {})}
          onSelectDisk={onSelectDisk ?? (() => {})}
          onBrowseDirectory={onBrowseDirectory ?? (() => {})}
          onBack={onBack ?? (() => {})}
          onStartInstall={onStartInstall}
        />
      </OnboardingScreenFrame>
    )
  }

  if (snapshot?.phase === 'installing' && snapshot.installPlan && snapshot.progress) {
    return (
      <OnboardingScreenFrame>
        <InstallProgressStep installPlan={snapshot.installPlan} progress={snapshot.progress} />
      </OnboardingScreenFrame>
    )
  }

  return (
    <OnboardingScreenFrame>
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-2xl font-semibold">正在分析这台机器</h1>
        <p className="text-sm text-[var(--fg-secondary)]">
          首次启动需要确认本地运行环境与存储布局，我们会在几秒内完成准备。
        </p>
        {errorMessage ? (
          <div className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-4">
            <div className="text-sm font-medium text-[var(--danger-border)]">初始化失败</div>
            <p className="mt-2 text-sm text-[var(--fg-secondary)]">{errorMessage}</p>
            <Button className="mt-4" variant="outline" onClick={onRetry}>
              重试
            </Button>
          </div>
        ) : null}
      </div>
    </OnboardingScreenFrame>
  )
}

function OnboardingScreenFrame({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex min-h-screen w-full items-center justify-center px-6 py-10">
      <div className="w-full">{children}</div>
    </section>
  )
}
