import {expect, test} from '@playwright/test'
import {loadContent} from '../../src/content/load'
import {LOOKS, seed} from './helpers'

const {articles, lessons} = loadContent('preview')
const title = (id: string) => articles.find(a => a.id === id)!.title
/** Урок, по которому написана ровно одна статья: в конце такого урока одна ссылка. */
const own = (id: string) => articles.filter(a => a.lessons.includes(id))

test('список: все статьи стоят по полкам, поиск даёт короткий ответ', async ({page}) => {
  await seed(page, {})
  await page.goto('/')
  await page.getByRole('navigation', {name: 'Главное меню'}).getByRole('link', {name: 'Статьи'}).click()
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Энциклопедия')
  const links = page.getByRole('main').getByRole('link')
  await expect(page.locator('.shelves').getByRole('link')).toHaveCount(articles.length)
  await expect(page.getByRole('region', {name: 'Чистота'}).getByRole('link')).toHaveText(articles.filter(a => a.group === 'purity').map(a => a.title))
  const find = page.getByRole('searchbox', {name: 'Что вы хотите узнать?'})
  await find.fill('вуду')
  await expect(links.first()).toContainText(title('omovenie'))
  await expect(links.first()).toContainText(articles.find(a => a.id === 'omovenie')!.lead)
  await find.fill('автобус')
  await expect(page.getByText(/^Ничего не нашлось/)).toBeVisible()
  await find.fill('')
  await expect(page.locator('.shelves').getByRole('link')).toHaveCount(articles.length)
})
test('после статьи кнопка браузера «назад» возвращает к тем же результатам поиска', async ({page}) => {
  await seed(page, {})
  await page.goto('/enciklopediya/')
  const find = page.getByRole('searchbox')
  await find.fill('свинина')
  await page.getByRole('link', {name: new RegExp(`^${title('eda').slice(0, 6)}`)}).click()
  await expect(page).toHaveURL(/\/enciklopediya\/eda\/$/)
  await page.goBack()
  await expect(find).toHaveValue('свинина')
  await expect(page.getByRole('link', {name: new RegExp(`^${title('eda').slice(0, 6)}`)})).toBeVisible()
})
for (const [i, a] of articles.entries())
  test(`статья ${a.id}: видно всё, экран не едет вбок`, async ({page}) => {
    await page.setViewportSize({width: 340, height: 740})
    await seed(page, {look: LOOKS[i % 2]})
    await page.goto(`/enciklopediya/${a.id}/`)
    await expect(page.getByRole('heading', {level: 1})).toHaveText(a.title)
    await expect(page).toHaveTitle(new RegExp(a.title.replace(/[()]/g, '\\$&')))
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', a.lead)
    await expect(page.getByText(a.lead, {exact: true})).toBeVisible()
    await expect(page.getByText('Имам ещё не проверил')).toBeVisible()
    const main = page.getByRole('main'), text = await main.innerText()
    for (const p of [a.what, a.how, a.why]) {
      await expect(main.getByRole('heading', {level: 2, name: p.title, exact: true})).toBeVisible()
      for (const line of [p.body, ...(p.steps ?? []), ...(p.points ?? []), ...(p.after ? [p.after] : [])]) expect(text).toContain(line)
      if (p.assetId || p.pose) await expect(main.getByRole('img', {name: p.title}).first()).toBeVisible()
    }
    if (a.proof.ayah) await expect(main.locator('.ayah [lang=ar]').first()).toBeVisible()
    if (a.proof.hadith) expect(text).toContain(a.proof.hadith.text)
    if (a.proof.note) expect(text).toContain(a.proof.note)
    for (const o of a.others ?? []) for (const s of [o.topic, ...o.says.map(x => x.text)]) expect(text).toContain(s)
    await expect(main.getByRole('list', {name: 'Источники'}).getByRole('listitem').first()).toBeVisible()
    for (const l of a.lessons) await expect(main.getByRole('region', {name: 'Урок на эту тему'}).getByRole('link', {name: lessons.find(x => x.id === l)!.title, exact: true})).toHaveAttribute('href', `/urok/${l}/`)
    for (const s of a.see) await expect(main.getByRole('region', {name: 'Читайте ещё'}).getByRole('link', {name: title(s), exact: true})).toHaveAttribute('href', `/enciklopediya/${s}/`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(340)
  })
test('аят из статьи открывается в Коране, крестик возвращает в статью', async ({page}) => {
  await seed(page, {})
  await page.goto('/enciklopediya/omovenie/')
  await page.locator('.ayah').getByRole('link', {name: 'Коран, 5:6'}).click()
  await expect(page.getByRole('article', {name: 'Аят 6', exact: true})).toBeInViewport()
  await page.getByRole('link', {name: 'Вернуться'}).click()
  await expect(page).toHaveURL(/\/enciklopediya\/omovenie\/$/)
})
test('поза в статье показана тому, кто выбрал: мужская или женская', async ({page}) => {
  await seed(page, {})
  await page.goto('/enciklopediya/rakaat/')
  const poses = page.getByRole('main').getByRole('img')
  const both = await poses.count()
  await page.getByRole('radio', {name: 'Для женщин'}).check()
  await expect(poses).toHaveCount(both / 2)
})
test('в конце урока есть ссылка на статью', async ({page}) => {
  const l = lessons.find(l => l.id === 'intro-02')!
  await seed(page, {at: {[l.id]: l.cards.length}})
  await page.goto(`/urok/${l.id}/`)
  for (const q of l.questions) {
    await page.getByRole('button', {name: q.options[q.answer]!, exact: true}).click()
    await page.getByRole('button', {name: 'Дальше', exact: true}).click()
  }
  await expect(page.getByRole('heading', {name: 'Урок пройден'})).toBeVisible()
  await page.getByRole('link', {name: own(l.id)[0]!.title, exact: true}).click()
  await expect(page).toHaveURL(new RegExp(`/enciklopediya/${own(l.id)[0]!.id}/$`))
})
