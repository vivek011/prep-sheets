import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4173',
    permissions: ['clipboard-read', 'clipboard-write'],
    // Set CHROMIUM_PATH to use a browser that is already installed.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  // Tests the built site in out/, so run `npm run build` first.
  webServer: { command: 'npx serve out -l 4173', url: 'http://localhost:4173', reuseExistingServer: false },
});
