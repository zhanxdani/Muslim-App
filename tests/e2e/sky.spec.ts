import {expect, test} from '@playwright/test'
import {LOOKS, seed} from './helpers'

/* Небо меняется пять раз в день, и надписи должны читаться на любом. axe не видит цвет картинки под буквами,
   поэтому прячем буквы, снимаем экран и сравниваем цвет надписи с настоящими точками под ней. */
const HOURS = {fajr: '06:30', day: '12:30', asr: '15:30', maghrib: '17:00', isha: '21:00'}
const PAGES = ['/', '/vremya/', '/namaz/', '/koran/', '/profil/']

for (const look of LOOKS)
  for (const [sky, hour] of Object.entries(HOURS))
   for (const cloudy of [false, true])
    test(`надписи на небе читаются: ${sky}, ${look}${cloudy ? ', облака под буквами' : ''}`, async ({page}) => {
      await page.clock.setFixedTime(new Date(`2026-12-22T${hour}:00+05:00`))
      await page.emulateMedia({reducedMotion: 'reduce'})
      await page.route('https://api.muftyat.kz/**', r => r.abort())
      await seed(page, {look, cityId: 72, xp: 40, done: {'purity-01': '2026-12-21'}})
      await page.goto('/vremya/')
      await expect(page.getByText('до намаза')).toBeVisible()
      const weak: string[] = []
      for (const width of [390, 1280]) {
        await page.setViewportSize({width, height: 844})
        for (const path of PAGES) {
          await page.goto(path)
          await expect(page.locator('html')).toHaveAttribute('data-sky', sky)
          await expect(page.locator('h1')).toBeAttached()
          await expect(page.locator('[data-wait=yes]')).toHaveCount(0) // иначе надпись успеет переехать между замером и снимком
          await page.evaluate(() => document.fonts.ready)
          // облака плывут: ставим копии каждого по всей его полосе, худший случай для надписи
          if (cloudy) await page.evaluate(() => { for (const c of document.querySelectorAll<HTMLElement>('.clouds span')) for (let x = -10; x < 100; x += 7) { const copy = c.cloneNode(true) as HTMLElement; copy.setAttribute('style', `top:${getComputedStyle(c).top};translate:${x}% 0;--c-w:${c.querySelector('svg')!.getBoundingClientRect().width}px!important`); c.parentElement!.prepend(copy) } })
          const words = await page.evaluate(() => {
            const out: {text: string; color: string; big: boolean; x: number; y: number; w: number; h: number}[] = []
            const area = document.querySelector('.sky')!, nav = document.querySelector('.nav')!
            const roots = innerWidth > 900 ? [area, nav] : [area]
            for (const root of roots) {
              const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
              while (walk.nextNode()) {
                const el = walk.currentNode.parentElement!
                // у карточек и плашек свой фон, их проверяет axe
                if (!walk.currentNode.textContent!.trim() || el.closest('.sr,.city,.card,.times-list,.chips span,.chip,[aria-current]') || !el.checkVisibility()) continue
                const range = document.createRange(); range.selectNodeContents(walk.currentNode)
                const css = getComputedStyle(el), size = parseFloat(css.fontSize)
                for (const r of range.getClientRects()) if (r.width > 2) out.push({text: walk.currentNode.textContent!.trim(), color: el instanceof SVGElement ? css.fill : css.color, big: size >= 24 || (size >= 18.66 && +css.fontWeight >= 700), x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height})
              }
            }
            return out
          })
          expect(words.length, path).toBeGreaterThan(path === '/' ? 0 : 1)
          await page.addStyleTag({content: '*{color:transparent!important;fill-opacity:1}text{fill:transparent!important}'})
          const shot = (await page.screenshot({fullPage: true, clip: await page.evaluate(() => ({x: 0, y: 0, width: innerWidth, height: Math.ceil(document.querySelector('.sky')!.getBoundingClientRect().bottom + scrollY)}))})).toString('base64')
          weak.push(...(await page.evaluate(async ({shot, words, where}) => {
            const img = new Image(); img.src = `data:image/png;base64,${shot}`; await img.decode()
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
            const g = c.getContext('2d', {willReadFrequently: true})!; g.drawImage(img, 0, 0)
            const lum = (p: number[]) => { const [r, g, b] = p.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! }
            return words.flatMap(w => {
              g.fillStyle = w.color; g.fillRect(0, 0, 1, 1); const ink = lum([...g.getImageData(0, 0, 1, 1).data].slice(0, 3))
              const d = g.getImageData(Math.max(0, w.x), Math.max(1, w.y), Math.max(1, w.w), Math.max(1, w.h)).data, all: number[] = []
              for (let i = 0; i < d.length; i += 28) { const b = lum([d[i]!, d[i + 1]!, d[i + 2]!]); all.push((Math.max(ink, b) + 0.05) / (Math.min(ink, b) + 0.05)) }
              // звёздочка под буквой не мешает, гора мешает: допускаем пять точек из ста
              all.sort((a, b) => a - b); const k = all[Math.floor(all.length * 0.05)]!
              return k < (w.big ? 3 : 4.5) ? [`${where}: «${w.text}» ${k.toFixed(2)}`] : []
            })
          }, {shot, words, where: `${path} ${width}`})))
        }
      }
      expect(weak).toEqual([])
    })
