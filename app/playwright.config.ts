import { defineConfig, devices } from '@playwright/test';

const customUrl = process.env.PLAY_ROUTE_TEST_URL;
const baseURL = customUrl || 'http://127.0.0.1:4319';
export default defineConfig({
  testDir: './tests/browser',
  timeout: 30_000,
  expect: { timeout: 5500 },
  workers: 2,
  reporter: [['list'], ['json', { outputFile: 'test-results/browser-results.json' }]],
  use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel: 'chrome', baseURL, colorScheme: 'dark', trace: 'retain-on-failure' },
  webServer: customUrl ? undefined : { command: 'npm run dev -- --port 4319', url: baseURL, reuseExistingServer: true },
});
