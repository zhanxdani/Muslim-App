import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 4, reporter: 'line', timeout: 20_000, expect: {timeout: 5_000},
  use: {baseURL: 'http://localhost:4173', viewport: {width: 390, height: 844}, locale: 'ru-RU', timezoneId: 'Europe/London', serviceWorkers: 'block', actionTimeout: 4_000},
  webServer: {command: 'node scripts/serve.mjs out 4173', url: 'http://localhost:4173', reuseExistingServer: false, timeout: 10_000},
})
