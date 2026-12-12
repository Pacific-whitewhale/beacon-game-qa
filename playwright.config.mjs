import { defineConfig } from '@playwright/test';

const port = 4373;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/serve.mjs', env: { PORT: String(port) }, url: baseURL },
});
