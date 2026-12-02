import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4327';

export default defineConfig({
  testDir: './tests',
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4327',
    url: baseURL,
  },
});
