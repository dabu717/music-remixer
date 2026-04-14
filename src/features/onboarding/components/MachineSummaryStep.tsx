import { Button } from '../../../components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card'
import type { MachineInspection, ModelBundle, ModelBundleId } from '../onboarding.types'

type MachineSummaryStepProps = {
  inspection: MachineInspection
  bundles: ModelBundle[]
  onContinue: () => void
  onRescan: () => void
}

const BUNDLE_TITLE_FALLBACK: Record<ModelBundleId, string> = {
  light: '轻量',
  standard: '标准',
  high_quality: '高质量',
}

const BUNDLE_PATH_FALLBACK: Record<
  ModelBundleId,
  { configPath: string; lmModelPath: string }
> = {
  light: {
    configPath: 'acestep-v15-xl-turbo',
    lmModelPath: 'acestep-5Hz-lm-0.6B',
  },
  standard: {
    configPath: 'acestep-v15-xl-base',
    lmModelPath: 'acestep-5Hz-lm-1.7B',
  },
  high_quality: {
    configPath: 'acestep-v15-xl-sft',
    lmModelPath: 'acestep-5Hz-lm-4B',
  },
}

export function MachineSummaryStep({
  inspection,
  bundles,
  onContinue,
  onRescan,
}: MachineSummaryStepProps) {
  const recommendedBundle = bundles.find((bundle) => bundle.id === inspection.recommendedBundleId)
  const recommendedDisk = inspection.disks.find((disk) => disk.id === inspection.recommendedDiskId)
  const recommendedBundleTitle =
    recommendedBundle?.title ?? BUNDLE_TITLE_FALLBACK[inspection.recommendedBundleId]
  const recommendedBundlePaths =
    recommendedBundle ?? BUNDLE_PATH_FALLBACK[inspection.recommendedBundleId]

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="mx-auto max-w-2xl space-y-2 text-center">
        <h1 className="text-2xl font-semibold">机器检测结果</h1>
        <p className="text-sm text-[var(--fg-secondary)]">
          已完成本机能力检测，请确认推荐的模型方案与安装磁盘。
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>硬件摘要</CardTitle>
            <CardDescription>当前机器的核心运行信息。</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <div className="text-[var(--fg-secondary)]">芯片</div>
              <div className="font-medium">{inspection.chipLabel}</div>
            </div>
            <div>
              <div className="text-[var(--fg-secondary)]">GPU</div>
              <div className="font-medium">{inspection.gpuLabel}</div>
            </div>
            <div>
              <div className="text-[var(--fg-secondary)]">建议显存档位</div>
              <div className="font-medium">
                {inspection.vramGb === null ? '未知' : `${inspection.vramGb} GB`}
              </div>
            </div>
            <div>
              <div className="text-[var(--fg-secondary)]">系统内存</div>
              <div className="font-medium">{inspection.systemMemoryGb} GB</div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-[var(--fg-secondary)]">默认磁盘</div>
              <div className="font-medium">
                {recommendedDisk?.mountPoint ?? inspection.recommendedDiskId}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>推荐方案</CardTitle>
            <CardDescription>基于显存和内存给出的默认模型档位。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <div className="text-[var(--fg-secondary)]">模型档位</div>
              <div className="font-medium">{recommendedBundleTitle}</div>
            </div>
            <div>
              <div className="text-[var(--fg-secondary)]">模型路径</div>
              <div className="font-medium">{recommendedBundlePaths.configPath}</div>
            </div>
            <div>
              <div className="text-[var(--fg-secondary)]">语言模型路径</div>
              <div className="font-medium">{recommendedBundlePaths.lmModelPath}</div>
            </div>
          </CardContent>
          <CardFooter className="gap-3">
            <Button type="button" variant="outline" onClick={onRescan}>
              重新检测
            </Button>
            <Button type="button" onClick={onContinue}>
              继续
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
