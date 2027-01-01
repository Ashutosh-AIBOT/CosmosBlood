import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './desktop',
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  retries: 0,
  reporter: [['list']],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: {
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  },
  projects: [
    {
      name: 'electron-desktop',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
});