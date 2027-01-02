import {expect, test, type Page} from '@playwright/test'
import {LOOKS, seed} from './helpers'

/* Страницы собраны заранее и о человеке не знают. Пока прогресс не прочитан, на экране не должно быть того,
   что через миг заменится: чужого урока, «Уровень 1», нуля дней. Такое место лучше ненадолго оставить пустым. */
const PAGES = ['/', '/put/', '/profil/', '/urok/intro-06/', '/stupen/intro/proverka/', '/povtorenie/', '/koran/', '/koran/sura/?s=36', '/vremya/', '/namaz/', '/namaz/fajr/', '/ramadan/', '/kibla/', '/zakyat/', '/dua/', '/dua/after/', '/dua/chetki/', '/enciklopediya/', '/enciklopediya/post/', '/akkaunt/', '/start/']
const days = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23']
const person = {
  start: 'curious', sex: 'f', goal: 20, days, xp: 60, scale: 1.15, ayahSize: 1.2, reading: '36:12', marks: ['2:255'], weak: ['intro-02/q2'], reviews: {'2026-12-23': 1}, cityId: 72,
  done: Object.fromEntries(['intro-01', 'intro-02', 'intro-03', 'intro-04', 'intro-05'].map((id, i) => [id, days[i % 4]])), at: {'intro-06': 2}, debt: 3, prayers: {'2026-12-24': ['fajr']},
}
const look = (page: Page) => page.evaluate(() => {
  const main = document.querySelector('main') ?? document.body
  const seen = main.innerText.split('\n').map(s => s.trim()).filter(Boolean)
  const on = [...main.querySelectorAll<HTMLInputElement>('input:checked')].filter(x => x.closest('label')?.checkVisibility({visibilityProperty: true})).map(x => `выбрано: ${x.closest('label')!.innerText.trim()}`)
  return [...seen, ...on]
})
for (const name of LOOKS) test(`первый кадр не показывает того, что тут же заменится, ${name}`, async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00+05:00'))
  await page.route('https://api.muftyat.kz/**', r => r.abort())
  await seed(page, {...person, look: name})
  const wrong: string[] = []
  for (const path of PAGES) {
    await page.route('**/_next/static/**/*.js', r => r.abort())
    await page.goto(path)
    const first = await look(page)
    await page.unroute('**/_next/static/**/*.js')
    await page.goto(path)
    await page.waitForFunction(() => !document.querySelector('[data-wait=yes]') && Object.keys(document.querySelector('main') ?? {}).some(k => k.startsWith('__react')))
    await page.waitForTimeout(250)
    const then = await look(page)
    // честное «загружаем» и невидимый заголовок для программы чтения можно
    wrong.push(...first.filter(s => !then.includes(s) && !['Загружаем расписание…', 'Аккаунт'].includes(s)).map(s => `${path} ${s}`))
  }
  expect(wrong).toEqual([])
})
