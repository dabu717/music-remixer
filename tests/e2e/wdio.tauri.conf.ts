import type { Options } from '@wdio/types'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function onboardingConfigPath() {
  if (process.platform === 'darwin') {
    return path.join(
      os.homedir(),
      'Library',
      'Application Support',
      'local-music-remixer',
      'onboarding.json'
    )
  }

  if (process.platform === 'win32') {
    return path.join(
      process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'),
      'local-music-remixer',
      'onboarding.json'
    )
  }

  return path.join(
    process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config'),
    'local-music-remixer',
    'onboarding.json'
  )
}

export const config: Options.Testrunner = {
  runner: 'local',
  autoCompileOpts: {
    tsNodeOpts: { project: '../../tsconfig.node.json' },
  },
  specs: ['./*.e2e.ts'],
  maxInstances: 1,
  capabilities: [
    {
      'tauri:options': {
        application: '../../src-tauri/target/release/local-music-remixer',
      },
    } as WebdriverIO.Capabilities,
  ],
  logLevel: 'warn',
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 60000,
  },
  beforeSession: () => {
    fs.rmSync(onboardingConfigPath(), { force: true })
  },
}
