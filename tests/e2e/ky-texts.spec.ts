import {expect, test, type Page} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {aboutFast, FAST_GROUPS} from '../../src/content/schema'
import {shelf, shelves} from '../../src/dua/shelves'
import {t} from '../../src/i18n/ky'
import {mushaf} from '../../src/quran/mushaf'
import {LOOKS, seed} from './helpers'

// Статьи, дуа, намазы, ответы и правила закята на кыргызском: каждое слово видно, экран узкого телефона не едет вбок.
const all = loadContent('preview', undefined, 'ky'), ru = loadContent('preview')
test.use({viewport: {width: 340, height: 740}, timezoneId: 'Asia/Almaty'})
async function open(page: Page, path: string, p: object = {}) {
  await page.clock.setFixedTime(new Date('2027-02-10T13:00:00+05:00'))
  await page.route('**/api/times-kg?*', r => r.abort())
  await seed(page, {lang: 'ky', cityId: 20001, ...p})
  await page.goto(path)
}
const fits = async (page: Page, where: string) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where}: экран не едет вбок`).toBe(true)
const flat = (s: string) => s.replace(/\s+/g, ' ')

for (const [i, a] of all.articles.entries())
  test(`кыргызская статья ${a.id}`, async ({page}) => {
    await open(page, `/ky/enciklopediya/${a.id}/`, {look: LOOKS[i % 2]})
    await expect(page.getByRole('heading', {level: 1})).toHaveText(a.title)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', a.lead)
    const main = page.getByRole('main'), text = await main.innerText()
    for (const s of [a.lead, a.proof.hadith?.text, a.proof.note, ...[a.what, a.how, a.why].flatMap(x => [x.title, x.body, ...(x.steps ?? []), ...(x.points ?? []), x.after]), ...(a.others ?? []).flatMap(o => [o.topic, ...o.says.map(x => x.text)])])
      if (s) expect(text).toContain(s)
    for (const l of a.lessons) await expect(main.getByRole('region', {name: t.wiki.lessons}).getByRole('link', {name: all.lessons.find(x => x.id === l)!.title, exact: true})).toHaveAttribute('href', `/ky/urok/${l}/`)
    for (const s of a.see) await expect(main.getByRole('region', {name: t.wiki.see}).getByRole('link', {name: all.articles.find(x => x.id === s)!.title, exact: true})).toHaveAttribute('href', `/ky/enciklopediya/${s}/`)
    await fits(page, a.id)
  })
for (const {group} of shelves(all.duas))
  test(`кыргызская полка «${t.dua.groups[group]}»`, async ({page}) => {
    await open(page, `/ky/dua/${group}/`)
    const list = shelf(all.duas, group), step = page.getByTestId('step')
    for (const [i, d] of list.entries()) {
      await expect(step.getByRole('heading', {level: 2})).toHaveText(d.title)
      const text = flat(await step.innerText())
      for (const s of [d.when, mushaf(d.arabic), d.translit, d.translation, d.note ?? '']) for (const line of s.split('\n')) expect(text).toContain(flat(line))
      await fits(page, d.id)
      if (i === list.length - 1) break
      if (d.repeat) await page.getByRole('button', {name: t.dua.skip}).click(); else await page.getByTestId('main').click()
    }
  })
all.guides.forEach((g, i) =>
  test(`кыргызский намаз ${g.id}: все шаги`, async ({page}) => {
    // здесь сверяются тексты, а не движение фигуры: его проверяет figure.spec.ts
    await page.emulateMedia({reducedMotion: 'reduce'})
    await open(page, `/ky/namaz/${g.id}/`, {look: LOOKS[i % 2]})
    await expect(page.getByRole('heading', {level: 1})).toHaveText(g.title)
    for (const [n, s] of g.steps.entries()) {
      await expect(page.getByRole('heading', {level: 2})).toHaveText(s.title)
      const text = flat(await page.getByRole('main').innerText())
      for (const x of [s.translation, s.note]) for (const line of (x ?? '').split('\n')) expect(text).toContain(flat(line))
      await fits(page, s.id)
      if (n < g.steps.length - 1) await page.getByRole('button', {name: t.next, exact: true}).click()
    }
  }))
const answers = {ramadan: FAST_GROUPS.flatMap(g => aboutFast(all.answers).filter(a => a.group === g)), kibla: all.answers.filter(a => a.group === 'qibla'), zakyat: all.answers.filter(a => a.group === 'zakat')}
for (const [path, list] of Object.entries(answers))
  test(`кыргызские ответы на странице ${path}: все открываются, русских нет`, async ({page}) => {
    await open(page, `/ky/${path}/`)
    const items = page.locator('details').filter({has: page.locator('.short')})
    await expect(items).toHaveCount(list.length)
    for (const [i, a] of list.entries()) {
      const one = items.nth(i)
      await one.locator('summary').click()
      await expect(one.locator('summary b')).toHaveText(a.q)
      await expect(one.locator('.short')).toHaveText(a.short)
      expect(flat(await one.innerText())).toContain(flat(a.body))
    }
    await fits(page, path)
    const html = await page.content()
    for (const a of ru.answers) expect(html).not.toContain(a.short)
  })
test('кыргызские правила закята', async ({page}) => {
  await open(page, '/ky/zakyat/')
  const html = await page.content(), z = all.zakat!
  for (const s of [z.nisab.text, z.year.text, z.herd.text, ...z.give.yes, ...z.give.no, ...z.give.how]) expect(html).toContain(s)
  for (const s of [ru.zakat!.nisab.text, ru.zakat!.year.text, ru.zakat!.herd.text]) expect(html).not.toContain(s)
})
test('поиск по-кыргызски понимает слова с окончаниями: статьи, дуа, ответы', async ({page}) => {
  for (const [path, q, title] of [
    ['/ky/enciklopediya/', 'намазды', all.articles.find(a => a.id === 'namaz')!.title],
    ['/ky/dua/', 'жаан', all.duas.find(d => d.id === 'dua-dozhd')!.title],
    ['/ky/ramadan/', 'унутуп', all.answers.find(a => a.id === 'post-zabyl')!.q],
  ] as const) {
    await open(page, path)
    await page.getByRole('searchbox').fill(q)
    await expect(page.getByText(title, {exact: true}).first(), q).toBeVisible()
  }
})
