import {readFileSync} from 'node:fs'
import {defineConfig} from '@playwright/test'
/** Проверка входа. Без настроек идёт на своей машине, с GATE_URL проверяет уже выложенный сайт. */
const live = process.env.GATE_URL
process.env.GATE_CODE ??= readFileSync('.dev.vars', 'utf8').match(/CODE="?(\d+)/)![1]
export default defineConfig({
  testDir: 'tests/gate', fullyParallel: true, workers: 3, reporter: 'line', timeout: 45_000, expect: {timeout: 10_000},
  use: {baseURL: live ?? 'http://localhost:4175', viewport: {width: 390, height: 844}, locale: 'ru-RU'},
  webServer: live ? undefined : {command: 'wrangler dev --port 4175 --local', url: 'http://localhost:4175/robots.txt', reuseExistingServer: false, timeout: 30_000},
})
