import { defineConfig, devices } from '@playwright/test';

const port = 4173;
// The same value the site was built with. GitHub Pages serves it from a folder, so the tests do too.
const basePath = process.env.BASE_PATH ?? '';
const copy = `node -e "require('fs').cpSync('out', '.site${basePath}', { recursive: true })"`;

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${port}${basePath}/`,
    permissions: ['clipboard-read', 'clipboard-write'],
    // Set CHROMIUM_PATH to use a browser that is already installed.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  // Tests the built site in out/, so run `npm run build` first.
  webServer: {
    command: basePath ? `${copy} && npx serve .site -l ${port}` : `npx serve out -l ${port}`,
    url: `http://localhost:${port}${basePath}/`,
    reuseExistingServer: false,
  },
});
