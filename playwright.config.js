import { defineConfig, devices } from '@playwright/test';

/** The real game in a real browser; WebGL runs in software, so it also works without a GPU. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240_000,
  workers: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:8080',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 720 }, locale: 'it-IT' } },
    { name: 'phone', use: { ...devices['Pixel 7'], locale: 'en-US' } },
  ],
  webServer: { command: 'npm start', port: 8080, reuseExistingServer: !process.env.CI },
});
