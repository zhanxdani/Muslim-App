// Картинки для установки на телефон: npm run build:public && npx tsx scripts/app-pictures.ts
// Экраны снимаются с открытой сборки, поэтому непроверенных имамом текстов на них быть не может.
import {spawn} from 'node:child_process'
import {chromium} from '@playwright/test'
import {existsSync} from 'node:fs'

const PORT = '4188', AT = new Date('2026-12-21T08:29:00Z')
const SHOTS = [['times', '/vremya/'], ['qibla', '/kibla/'], ['me', '/profil/'], ['wide', '/vremya/']] as const
/** Быстрые входы: те же значки, что в меню сайта, у дуа чётки. */
const ICONS = {
  times: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2"/>',
  prayer: '<path d="M4 20v-7a8 8 0 0 1 16 0v7zM12 5V2M9 20v-4a3 3 0 0 1 6 0v4"/>',
  quran: '<path d="M12 6.5C9.5 4.6 6.4 4 3 4v14c3.4 0 6.5.6 9 2.500 2.500-1.900 5.600-2.500 9-2.500V4c-3.400 0-6.500.600-9 2.500zM12 6.500v14"/>',
  dua: `<g fill="#fff" stroke="none">${Array.from({length: 11}, (_, i) => { const a = ((i + .5) / 11) * 2 * Math.PI + Math.PI / 2; return `<circle cx="${(12 + 6.4 * Math.cos(a)).toFixed(2)}" cy="${(9.6 + 6.4 * Math.sin(a)).toFixed(2)}" r="1.45"/>` }).join('')}</g><path d="M12 16.500v5"/>`,
}
if (!existsSync('out-public/vremya')) throw new Error('сначала npm run build:public')
const server = spawn('node_modules/.bin/tsx', ['scripts/serve.ts', 'out-public', PORT], {stdio: 'ignore'})
try {
  const browser = await chromium.launch()
  await new Promise(done => setTimeout(done, 1500))
  await Promise.all([
    ...(['ru', 'ky'] as const).flatMap(lang => SHOTS.map(async ([name, path]) => {
      const wide = name === 'wide', context = await browser.newContext({viewport: wide ? {width: 1280, height: 800} : {width: 412, height: 892}, deviceScaleFactor: wide ? 1 : 2, timezoneId: 'Asia/Bishkek'}), page = await context.newPage()
      const day = (n: number) => new Date(Date.UTC(2026, 11, 21 - n)).toISOString().slice(0, 10)
      const saved = JSON.stringify({met: true, lang, cityId: 20001, xp: 140, days: [3, 2, 1, 0].map(day), done: {'intro-01': day(3), 'intro-02': day(2), 'intro-03': day(1), 'intro-04': day(0)}})
      await page.addInitScript(`localStorage.setItem('put.v1', ${JSON.stringify(saved)})`)
      await page.clock.setFixedTime(AT)
      await page.route('**/api/**', r => r.abort())
      await page.goto(`http://localhost:${PORT}${lang === 'ky' ? '/ky' : ''}${path}`, {waitUntil: 'networkidle'})
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(1500)
      await page.screenshot({path: `public/app-${lang}-${name}.jpg`, type: 'jpeg', quality: 82})
      await context.close()
    })),
    ...Object.entries(ICONS).map(async ([name, icon]) => {
      const page = await browser.newPage({viewport: {width: 192, height: 192}})
      await page.setContent(`<body style="margin:0"><svg viewBox="-7 -7 38 38" width="192" height="192" style="display:block" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="19" fill="#0b7a84" stroke="none"/>${icon}</svg>`)
      await page.screenshot({path: `public/icon-${name}.png`, omitBackground: true})
      await page.close()
    }),
  ])
  await browser.close()
} finally { server.kill() }
