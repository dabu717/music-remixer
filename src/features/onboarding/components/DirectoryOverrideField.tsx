import { Button } from '../../../components/ui/button'

type DirectoryOverrideFieldProps = {
  rootPath: string
  isBrowsingDirectory?: boolean
  onBrowseDirectory: () => void | Promise<void>
}

export function DirectoryOverrideField({
  rootPath,
  isBrowsingDirectory = false,
  onBrowseDirectory,
}: DirectoryOverrideFieldProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--bg-panel)] p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">安装目录</h2>
          <p className="text-sm text-[var(--fg-secondary)]">
            默认会自动创建统一根目录，模型、资料库和数据库都会放在这里。
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={isBrowsingDirectory}
          aria-busy={isBrowsingDirectory}
          onClick={() => void onBrowseDirectory()}
        >
          {isBrowsingDirectory ? '正在打开目录选择器…' : '更改目录'}
        </Button>
      </div>

      <div className="mt-4 rounded-xl border border-white/8 bg-black/10 px-4 py-3 text-sm text-[var(--fg-primary)]">
        {rootPath}
      </div>
      <p className="mt-3 text-xs text-[var(--fg-secondary)]">
        会打开系统目录选择器，选中的目录会作为后续模型、资料库和缓存的统一根目录。
      </p>
    </div>
  )
}
