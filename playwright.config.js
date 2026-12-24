import { defineConfig } from '@playwright/test'

// Every request to Supabase is answered by the tests, so no real account, table or email is touched.
const port = 5188
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.js',
  fullyParallel: true,
  workers: 4,
  timeout: 45000,
  retries: 0,
  reporter: 'list',
  use: { baseURL: `http://localhost:${port}`, channel: process.env.CI ? undefined : 'chrome', viewport: { width: 1280, height: 900 } },
  webServer: {
    command: `npx vite --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: false,
    env: { VITE_SUPABASE_URL: 'https://test-project.supabase.co', VITE_SUPABASE_ANON_KEY: 'test-key' },
  },
})
