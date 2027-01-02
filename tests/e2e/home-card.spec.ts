import {expect, test} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {LOOKS, seed} from './helpers'

/* Карточка следующего урока лежит поверх пейзажа. Название бывает длинным, а она не должна закрывать
   приветствие, время намаза и очки. Проверяем каждый урок по очереди. */
const LESSONS = loadContent('preview').lessons.map(l => l.id)
const PARTS = 8 // уроков много, каждая часть берёт свои
for (const look of LOOKS) for (let part = 0; part < PARTS; part++)
  test(`карточка урока ничего не закрывает: ${look}, часть ${part + 1}`, async ({page}) => {
    await page.clock.setFixedTime(new Date('2026-12-22T07:45:00+05:00'))
    await page.emulateMedia({reducedMotion: 'reduce'})
    await page.route('https://api.muftyat.kz/**', r => r.abort())
    await seed(page, {look, cityId: 72, xp: 1240, days: ['2026-12-21', '2026-12-22']})
    await page.goto('/')
    const ids = LESSONS // пройдены сегодня: над уроком стоит ещё строка «На сегодня достаточно», карточка самая высокая
    expect(ids.length).toBeGreaterThan(10)
    const covered: string[] = []
    for (const [i, id] of ids.entries()) {
      if (i % PARTS !== part) continue
      await page.evaluate(done => localStorage.setItem('put.v1', JSON.stringify({...JSON.parse(localStorage.getItem('put.v1')!), done})), Object.fromEntries(ids.slice(0, i).map(x => [x, '2026-12-22'])))
      await page.reload()
      await expect(page.locator(`.next a[href="/urok/${id}/"]`)).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      for (const width of [340, 390, 768, 900, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({width, height: 800})
        covered.push(...await page.evaluate(([id, width]) => {
          const a = document.querySelector('.next')!.getBoundingClientRect()
          return [...document.querySelectorAll('.hero .greeting, .hero .date, .hero .stats, .hero .left p, .hero .five')].flatMap(e => {
            const b = e.getBoundingClientRect()
            return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom + 6 && b.top < a.bottom ? [`${width}px ${id}: «${e.textContent}»`] : []
          })
        }, [id, width] as const))
      }
    }
    expect(covered).toEqual([])
  })
