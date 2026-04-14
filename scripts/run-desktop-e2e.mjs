import { spawnSync } from 'node:child_process'

const args = process.argv.slice(2)

if (process.platform === 'darwin') {
  console.error(
    [
      '桌面 E2E 当前未执行：Tauri 官方 WebDriver 在 macOS 上不受支持。',
      '原因是 macOS 缺少可供 Tauri 使用的 WKWebView WebDriver 工具。',
      '建议把 desktop E2E 放到 Linux/Windows CI 上执行。',
    ].join('\n')
  )
  process.exit(1)
}

const tauriDriverCheck = spawnSync('tauri-driver', ['--version'], {
  stdio: 'ignore',
  shell: true,
})

if (tauriDriverCheck.status !== 0) {
  console.error(
    [
      '桌面 E2E 当前未执行：缺少 `tauri-driver`。',
      '可安装：`cargo install tauri-driver`',
    ].join('\n')
  )
  process.exit(1)
}

const result = spawnSync('pnpm', ['exec', 'wdio', 'run', './tests/e2e/wdio.tauri.conf.ts', ...args], {
  stdio: 'inherit',
  shell: true,
})

process.exit(result.status ?? 1)
