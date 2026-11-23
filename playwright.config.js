import { defineConfig, devices } from '@playwright/test';

const port=process.env.PERSONA_TEST_PORT || '3001';
const baseURL='http://127.0.0.1:'+port;
export default defineConfig({
  testDir: './test/browser',
  timeout: 30000,
  use: { baseURL, channel: 'chrome', ...devices['Pixel 7'], screenshot: 'only-on-failure' },
  webServer: { command: 'node server.js', env: { PORT: port, AUTO_REFRESH: 'false' }, url: baseURL, reuseExistingServer: false },
});
