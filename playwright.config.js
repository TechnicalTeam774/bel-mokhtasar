// UI tests run the built app (www/) in Chromium at phone size.
// In CI Playwright's own Chromium is installed; elsewhere PW_CHROME_PATH can point at a local Chrome.
import { defineConfig } from '@playwright/test';

const chrome = process.env.PW_CHROME_PATH;

export default defineConfig({
  testDir: 'tests/ui',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 390, height: 844 },
    locale: 'ar-EG',
    permissions: ['clipboard-read', 'clipboard-write'],
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    launchOptions: chrome ? { executablePath: chrome, args: ['--no-sandbox'] } : {},
  },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 20000,
  },
  projects: [{ name: 'phone', use: { browserName: 'chromium' } }],
});
