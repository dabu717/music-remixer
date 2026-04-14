import { Button } from '../../../components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card'
import type {
  DownloadSource,
  InstallPlan,
  MachineInspection,
  ModelBundle,
  ModelBundleId,
} from '../onboarding.types'
import { BundleCardGroup } from './BundleCardGroup'
import { DownloadSourceSelector } from './DownloadSourceSelector'
import { DirectoryOverrideField } from './DirectoryOverrideField'
import { DiskSelector } from './DiskSelector'

type InstallPlanStepProps = {
  inspection: MachineInspection
  bundles: ModelBundle[]
  installPlan: InstallPlan
  selectedBundleId: ModelBundleId
  selectedDownloadSource: DownloadSource
  isBrowsingDirectory?: boolean
  onSelectBundle: (bundleId: ModelBundleId) => void
  onSelectDownloadSource: (downloadSource: DownloadSource) => void
  onSelectDisk: (diskId: string) => void
  onBrowseDirectory: () => void | Promise<void>
  onBack: () => void
  onStartInstall?: () => void
}

export function InstallPlanStep({
  inspection,
  bundles,
  installPlan,
  selectedBundleId,
  selectedDownloadSource,
  isBrowsingDirectory = false,
  onSelectBundle,
  onSelectDownloadSource,
  onSelectDisk,
  onBrowseDirectory,
  onBack,
  onStartInstall,
}: InstallPlanStepProps) {
  const selectedBundle =
    bundles.find((bundle) => bundle.id === selectedBundleId) ??
    bundles.find((bundle) => bundle.id === inspection.recommendedBundleId)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="mx-auto max-w-3xl space-y-2 text-center">
        <h1 className="text-2xl font-semibold">安装确认</h1>
        <p className="text-sm text-[var(--fg-secondary)]">
          确认模型方案和安装位置后，初始化会在当前页面完成依赖安装与模型下载。
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        <div className="space-y-5">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">安装位置与模型方案</h2>
            <p className="text-sm text-[var(--fg-secondary)]">
              默认优先推荐显存适配的模型档位，并把所有资源写入同一个工作目录。
            </p>
          </div>

          <DiskSelector
            disks={inspection.disks}
            selectedDiskId={installPlan.selectedDiskId}
            onSelectDisk={onSelectDisk}
          />

          <DirectoryOverrideField
            rootPath={installPlan.rootPath}
            isBrowsingDirectory={isBrowsingDirectory}
            onBrowseDirectory={onBrowseDirectory}
          />

          <DownloadSourceSelector
            selectedDownloadSource={selectedDownloadSource}
            onSelectDownloadSource={onSelectDownloadSource}
          />

          <BundleCardGroup
            bundles={bundles}
            selectedBundleId={selectedBundleId}
            recommendedBundleId={inspection.recommendedBundleId}
            onSelectBundle={onSelectBundle}
          />
        </div>

        <Card className="h-fit bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))]">
          <CardHeader>
            <CardTitle>安装摘要</CardTitle>
            <CardDescription>后续模型、歌曲资料库与缓存都会统一写入以下结构。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <SummaryRow label="当前方案" value={selectedBundle?.title ?? selectedBundleId} />
            <SummaryRow
              label="下载源"
              value={selectedDownloadSource === 'modelscope' ? 'ModelScope' : 'Hugging Face'}
            />
            <SummaryRow label="根目录" value={installPlan.rootPath} />
            <SummaryRow label="模型目录" value={installPlan.modelsPath} />
            <SummaryRow label="资料库目录" value={installPlan.libraryPath} />
            <SummaryRow label="数据库" value={installPlan.dbPath} />
            <SummaryRow label="缓存" value={installPlan.cachePath} />
            <SummaryRow label="日志" value={installPlan.logsPath} />
            {selectedBundle ? (
              <div className="rounded-xl border border-white/8 bg-black/10 px-4 py-3 text-xs text-[var(--fg-secondary)]">
                预计下载体积约 {(selectedBundle.estimatedSizeBytes / 1024 / 1024 / 1024).toFixed(0)}{' '}
                GB，模型组合为 {selectedBundle.configPath} + {selectedBundle.lmModelPath}。
              </div>
            ) : null}
          </CardContent>
          <CardFooter className="gap-3">
            <Button type="button" variant="outline" onClick={onBack}>
              返回
            </Button>
            <Button type="button" disabled={!onStartInstall} onClick={onStartInstall}>
              开始下载并安装
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1 rounded-xl border border-white/8 bg-black/10 px-4 py-3">
      <div className="text-xs uppercase tracking-[0.18em] text-[var(--fg-secondary)]">{label}</div>
      <div className="break-all text-sm text-[var(--fg-primary)]">{value}</div>
    </div>
  )
}
