/**
 * Cynthia Browser v6 Playwright E2E scaffold.
 * Runs against a local Node server; install @playwright/test to use it:
 *   npx playwright install chromium && npx playwright test
 */
export default {
  testDir: './test/e2e',
  timeout: 30000,
  retries: 1,
  use: {
    baseURL: process.env.CYNTHIA_E2E_URL || 'http://127.0.0.1:3211',
    headless: true,
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node src/server.js',
    url: 'http://127.0.0.1:3211/healthz',
    reuseExistingServer: !process.env.CI,
    env: { PORT: '3211', HOST: '127.0.0.1' },
  },
};
