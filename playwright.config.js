import { defineConfig } from '@playwright/test'
// Uses the Google Chrome already installed on this computer, at iPhone width
export default defineConfig({
  testDir: 'tests', testMatch: '*.spec.js', fullyParallel: true, workers: 3, reporter: 'list', timeout: 20000,
  use: { baseURL: 'http://localhost:5199', channel: 'chrome', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, actionTimeout: 5000 },
  webServer: { command: 'npx vite --port 5199 --strictPort', url: 'http://localhost:5199', reuseExistingServer: false },
})
