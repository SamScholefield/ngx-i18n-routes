import { resolve } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests of the demo app, against its production build: the build that
 * installed the packed library from node_modules. Run them with
 * `nx e2e test-app`, which builds first.
 */

const workspaceRoot = resolve(__dirname, '../..');
const port = Number(process.env['E2E_PORT'] ?? 4310);
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  // Not `*.spec.ts`: that name belongs to the unit tests.
  testMatch: '**/*.e2e.ts',
  outputDir: resolve(workspaceRoot, 'dist/.playwright/test-app'),
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  // A test that passes on a second try has not passed.
  retries: 0,
  reporter: process.env['CI'] ? [['list'], ['github']] : 'list',
  use: {
    baseURL: origin,
    // Fixed, so that "the browser's language" means the same on every machine.
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Set E2E_BROWSER_CHANNEL=chrome to use the Chrome installed on this
        // machine, and skip downloading Playwright's own Chromium.
        channel: process.env['E2E_BROWSER_CHANNEL'] || undefined,
      },
    },
  ],
  webServer: {
    command: `node tools/serve-dist.mjs dist/apps/test-app/browser ${port}`,
    cwd: workspaceRoot,
    url: origin,
    // Always the build that was just made, never a server left over from before.
    reuseExistingServer: false,
  },
});
