import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 4, reporter: 'line', timeout: 20_000, expect: {timeout: 5_000},
  use: {baseURL: 'http://localhost:4173', viewport: {width: 390, height: 844}, locale: 'ru-RU', timezoneId: 'Europe/London', serviceWorkers: 'block', actionTimeout: 4_000},
  webServer: [['out', 4173], ['out-public', 4174]].map(([dir, port]) => ({command: `npx tsx scripts/serve.ts ${dir} ${port}`, url: `http://localhost:${port}`, reuseExistingServer: false, timeout: 10_000})),
})
