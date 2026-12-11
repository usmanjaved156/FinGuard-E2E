import { defineConfig, devices } from '@playwright/test';
import { envConfig } from './src/config/env.config';

/**
 * Native Playwright Test Configuration (Companion Runner)
 * Generates Playwright HTML Report (`playwright-report/index.html`) + Traces
 * alongside the primary Cucumber BDD engine.
 */
export default defineConfig({
  testDir: './src/specs',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  workers: envConfig.PARALLEL_WORKERS,
  timeout: envConfig.DEFAULT_TIMEOUT_MS,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'reports/junit/playwright-junit.xml' }],
    ['allure-playwright', { resultsDir: 'allure-results', detail: true, suiteTitle: true }],
  ],
  use: {
    baseURL: envConfig.UI_BASE_URL,
    headless: envConfig.HEADLESS,
    viewport: { width: envConfig.VIEWPORT_WIDTH, height: envConfig.VIEWPORT_HEIGHT },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: envConfig.DEFAULT_TIMEOUT_MS,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
