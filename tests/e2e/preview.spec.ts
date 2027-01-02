import {globSync, readFileSync} from 'node:fs'
import {expect, test} from '@playwright/test'
import {config} from '../../src/config'
import {loadQuran} from '../../src/content/quran'
import {isApproved} from '../../src/content/review'
import {t as ky} from '../../src/i18n/ky'
import {t} from '../../src/i18n/ru'
import {mushaf} from '../../src/quran/mushaf'
import {seed} from './helpers'

/** Знаки аята в файлах бывают старыми и нынешними: сравниваем всё в нынешнем виде. */
const files = (dir: string) => globSync(`${dir}/**/*.{html,js,txt,json,svg,webmanifest}`).filter(f => !f.includes('/zapas/')).map(f => [f, mushaf(readFileSync(f, 'utf8'))] as const)
/** Куски текста без кавычек и переносов: в разных файлах сборки они записаны по-разному. */
const pieces = (x: unknown, skip = ['review']): string[] =>
  typeof x === 'string' ? x.split(/["\\\n<>&]/).map(s => s.trim()).filter(s => s.length > 11 && /[А-Яа-я\u0600-\u06ff]/.test(s))
  : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (skip.includes(k) ? [] : pieces(v, skip))) : []
/** Цитаты из книг нужны только имаму: на сайт они не уходят. */
const shown = (item: unknown) => pieces(item, ['review', 'quote'])
const secret = globSync('content/{lessons,tests,prayers,articles,answers,duas,learn,ky}/**/*.json').map(f => [f, JSON.parse(readFileSync(f, 'utf8'))] as const).filter(([, x]) => !isApproved(x)).map(([f, x]) => [f, JSON.parse(mushaf(JSON.stringify(x)))] as const)

// поэтому запас ниже отдельно не просматривается: в нём дословно эти же файлы и ничего сверх них
test('в запасе для работы без сети только сами страницы, слово в слово', () => {
  for (const [dir, base] of [['out', ''], ['out/ky', '/ky'], ['out-public', ''], ['out-public/ky', '/ky']] as const) {
    const at = (f: string) => JSON.parse(readFileSync(`${dir}/zapas/${f}`, 'utf8')), names = globSync('*', {cwd: `${dir}/zapas`}), {build} = at('now.json') as {build: string}
    const list = at(`list-${build}.json`) as {packs: [string, string[]][]; files: string[]}
    expect(names.sort(), dir).toEqual([...list.packs.map(([n]) => n), `list-${build}.json`, 'now.json'].sort())
    for (const [name] of list.packs) for (const [f, text] of Object.entries(at(name) as Record<string, string>)) expect(text === readFileSync(dir + f.slice(base.length), 'utf8'), `${dir}${f}`).toBe(true)
  }
})
test('в открытой сборке нет ни строки без отметки имама', () => {
  test.skip(!secret.length, 'всё проверено')
  const open = files('out-public'), closed = files('out')
  expect(open.length).toBeGreaterThan(20)
  // названия мазхабов и другие слова самого сайта есть и в текстах, и в открытой сборке
  const own = [...pieces(t), ...pieces(ky)]
  for (const [name, item] of secret) {
    const seen = [...new Set(shown(item))], all = [...new Set([...pieces(item), ...seen])]
    // короткий ответ о посте и дуа в одно слово: хотя бы повод, пояснение и название источника
    expect(seen.length, name).toBeGreaterThan(/^content\/(ky\/)?(answers|duas)/.test(name) ? 2 : 5)
    // тот же поиск обязан находить эти строки в закрытой сборке, иначе он ничего не доказывает
    expect(seen.filter(p => !closed.some(([, text]) => text.includes(p))), `${name}: не нашлось в закрытой сборке`).toEqual([])
    expect(all.filter(p => !own.includes(p) && open.some(([, text]) => text.includes(p))), `${name}: попало в открытую сборку`).toEqual([])
  }
  const art = (JSON.parse(readFileSync('content/assets.json', 'utf8')) as {file: string; kind: string; review: unknown}[]).filter(a => a.kind === 'art' && !a.review)
  // в сборке рисунок записан то как есть, то внутри строки с косыми чертами: сравниваем без кавычек, черт и пробелов
  const bare = (s: string) => s.replace(/\\u003[cC]/g, '<').replace(/\\u003[eE]/g, '>').replace(/\\n|["\\\s]/g, '')
  const [openBare, closedBare] = [open, closed].map(list => list.filter(([f]) => /\.(html|txt|js|svg)$/.test(f)).map(([, text]) => bare(text)))
  for (const a of art) {
    const svg = bare(readFileSync(`content/${a.file}`, 'utf8')), mid = Math.floor(svg.length / 2), line = svg.slice(mid - 100, mid + 100)
    expect(line.length, a.file).toBe(200)
    expect(closedBare!.some(text => text.includes(line)), a.file).toBe(true)
    expect(openBare!.some(text => text.includes(line)), a.file).toBe(false)
  }
})
test('в открытой сборке нет Корана, пока перевод не проверен', async ({page}) => {
  test.setTimeout(90_000) // два перевода по шесть тысяч строк
  test.skip(!!loadQuran('public'), 'перевод проверен')
  const [open, closed] = ['out-public', 'out'].map(dir => files(dir).map(([, text]) => text).join('\n'))
  for (const lang of ['ru', 'ky'] as const) for (const [, pack] of loadQuran('preview', undefined, lang)!.packs) for (const ayahs of Object.values(pack)) for (const line of [ayahs[0]!, ayahs.at(-1)!].flatMap(([arabic, sense]) => [mushaf(arabic), sense].flatMap(x => pieces(x)))) {
    expect(closed!.includes(line), line).toBe(true)
    // бисмилля и отдельные слова есть и в других местах сайта, поэтому ищем только длинное
    if (line.length > 40) expect(open!.includes(line), line).toBe(false)
  }
  await page.goto('http://localhost:4174/koran/')
  await expect(page.getByText('Раздел откроется, когда имам проверит перевод.')).toBeVisible()
  await page.goto('http://localhost:4174/koran/sura/?s=2')
  await expect(page.getByRole('heading', {name: 'Такой страницы нет'})).toBeVisible()
  await page.goto('http://localhost:4174/ky/koran/')
  await expect(page.getByText('Бөлүм имам котормону текшергенден кийин ачылат.')).toBeVisible()
  await page.goto('http://localhost:4174/ky/koran/sura/?s=2')
  await expect(page.getByRole('heading', {name: 'Мындай барак жок'})).toBeVisible()
})
test('закрытый показ спрятан от поисковиков, открытый нет', async ({request}) => {
  expect(await (await request.get('/robots.txt')).text()).toMatch(/Disallow: \/\s*$/m)
  for (const [f, text] of files('out').filter(([f]) => f.endsWith('.html'))) expect(text, f).toContain('noindex')
  expect(readFileSync('out-public/robots.txt', 'utf8')).not.toMatch(/Disallow: \/\s*$/m)
  expect(readFileSync('out-public/index.html', 'utf8')).not.toContain('noindex')
})
test('открытый сайт без проверенных текстов честно говорит, что уроки готовятся', async ({page}) => {
  const base = 'http://localhost:4174'
  await seed(page, {})
  await page.goto(base)
  await expect(page.getByText('Уроки готовятся')).toBeVisible()
  await expect(page.getByText('Все готовые уроки пройдены')).toHaveCount(0)
  await expect(page.getByRole('img', {name: /барса/})).toHaveCount(0)
  await page.goto(`${base}/namaz/`)
  await expect(page.getByText('Скоро')).toHaveCount(6)
  await page.goto(`${base}/enciklopediya/`)
  await expect(page.getByText('Статьи появятся здесь, когда их проверит имам.')).toBeVisible()
  await page.goto(`${base}/enciklopediya/omovenie/`)
  await expect(page.getByRole('heading', {name: 'Такой страницы нет'})).toBeVisible()
  await page.goto(`${base}/urok/purity-02/`)
  await expect(page.getByRole('heading', {name: 'Такой страницы нет'})).toBeVisible()
  await page.getByRole('link', {name: 'На главную'}).click()
  await expect(page).toHaveURL(`${base}/`)
})
test('имя и значок приложения берутся из настроек', async ({request}) => {
  const m = await (await request.get('/manifest.webmanifest')).json()
  expect(m).toMatchObject({name: config.name, short_name: config.name, lang: 'ru', start_url: '/', display: 'standalone'})
  for (const s of [...m.screenshots, ...m.shortcuts.flatMap((x: {icons: {src: string}[]}) => x.icons)]) expect((await request.get(s.src)).ok(), s.src).toBe(true)
  for (const icon of m.icons) {
    const r = await request.get(icon.src)
    expect(r.ok(), icon.src).toBe(true)
    if (icon.type === 'image/png') { const b = await r.body(); expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`).toBe(icon.sizes) }
  }
})
