import type { Options } from '@wdio/types'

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
}
