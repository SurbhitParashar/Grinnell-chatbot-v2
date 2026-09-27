import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './test/browser',
  timeout: 30000,
  use: { baseURL: 'http://127.0.0.1:3001', channel: 'chrome', ...devices['Pixel 7'], screenshot: 'only-on-failure' },
  webServer: { command: 'node server.js', env: { PORT: '3001', AUTO_REFRESH: 'false' }, url: 'http://127.0.0.1:3001', reuseExistingServer: false },
});
