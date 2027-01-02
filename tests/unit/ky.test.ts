import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadQuran} from '@/content/quran'
import {t as ky} from '@/i18n/ky'
import {t as ru} from '@/i18n/ru'
import {bootScript} from '@/progress/boot'

type Tree = {[key: string]: Tree | string | (string | string[])[] | ((...a: never[]) => string)}
/** Все концы словаря: строки как есть, функции вызваны с пробными значениями. */
function leaves(tree: Tree, path = ''): [string, string][] {
  return Object.entries(tree).flatMap(([k, v]): [string, string][] => {
    const at = path ? `${path}.${k}` : k
    if (typeof v === 'string') return [[at, v]]
    if (Array.isArray(v)) return v.flatMap((s, i): [string, string][] => (Array.isArray(s) ? s.map((x, j) => [`${at}.${i}.${j}`, x]) : [[`${at}.${i}`, s]]))
    if (typeof v !== 'function') return leaves(v, at)
    const args = at === 'qibla.side' || at === 'qibla.from' || at === 'qibla.dial' ? ['wsw', 255] : /date|checked|last$|^dates\.(dayMonth|parts|weekday)/.test(at) ? ['2026-12-21', '2026-12-21'] : at.endsWith('pose') ? ['Кыям', 'male'] : /^zakat\.(sum|exact)$/.test(at) ? [3, 'kgs'] : at.endsWith('facts') ? [7, 'mecca'] : [3, 5, 7]
    return [[at, String((v as (...a: unknown[]) => unknown)(...args))]]
  })
}

test('в кыргызском словаре те же ключи, что в русском, и ни одной пустой надписи', () => {
  const own = leaves(ky as unknown as Tree), base = leaves(ru as unknown as Tree)
  expect(own.map(([k]) => k)).toEqual(base.map(([k]) => k))
  for (const [k, v] of own) { expect(v.trim(), k).not.toBe(''); expect(v, k).not.toMatch(/undefined|NaN|\[object/) }
})
test('кыргызская сборка больше не отсылает к русскому: все тексты переведены, искать можно по-кыргызски', () => {
  // города в списке и правда записаны по-русски и латиницей, а кнопки телефона там, где он сам по-русски
  const own = leaves(ky as unknown as Tree).filter(([k]) => !k.startsWith('place.') && !k.startsWith('times.city.') && !k.startsWith('city.') && !k.startsWith('install.'))
  expect(own.filter(([, v]) => /орусча|орус тилинде/.test(v))).toEqual([])
  const examples = leaves(ky as unknown as Tree).filter(([k]) => k.endsWith('.example'))
  expect(examples.length).toBeGreaterThan(2)
  for (const [k, v] of examples) expect(v, k).not.toMatch(/вуду|свинина|дорога|болезнь|жвачка/)
})
test('кыргызские числа со словом не склоняются, стороны света составные', () => {
  expect(ky.progress.days(1)).toBe('1 күн')
  expect(ky.progress.days(5)).toBe('5 күн')
  expect(ky.qibla.side('wsw')).toBe('батыш, түштүккө жакыныраак')
  expect(ky.zakat.date('2026-12-21')).toContain('2026')
})
test('кыргызские даты пишутся своей таблицей: в браузерах кыргызских дат может не быть', () => {
  expect(ky.dates.dayMonth('2027-02-08')).toBe('8-февраль')
  expect(ky.dates.parts('2027-02-08')).toEqual(['8', 'февраль'])
  expect(ky.dates.weekday('2027-02-08')).toBe('дүйшөмбү')
  expect(ky.dates.weekday('2027-02-14')).toBe('жекшемби')
  expect(ky.dates.number(1234567)).toBe('1\u00a0234\u00a0567')
  expect(ky.zakat.date('2026-12-21')).toBe('21-декабрь 2026-ж.')
  expect(ky.checked('Имам', '2026-12-21')).toBe('Текшерген: Имам, 21-декабрь 2026-ж.')
  expect(ru.dates.dayMonth('2027-02-08')).toBe('8 февраля')
  expect(ru.dates.parts('2027-02-08')).toEqual(['8', 'февраля'])
  expect(ru.dates.weekday('2027-02-08')).toBe('понедельник')
  expect(ru.dates.number(1234567)).toBe((1234567).toLocaleString('ru'))
})

const kyQuran = loadQuran('preview', undefined, 'ky')!, ruQuran = loadQuran('preview')!
test('кыргызский Коран: 114 сур, арабский текст тот же, перевод Хакимова', () => {
  expect(kyQuran.suras).toHaveLength(114)
  expect(kyQuran.suras.map(s => [s.n, s.arabic, s.place, s.ayahs])).toEqual(ruQuran.suras.map(s => [s.n, s.arabic, s.place, s.ayahs]))
  const text = (q: typeof kyQuran, n: number) => q.packs.get(q.suras[n - 1]!.pack)![n]!
  for (const s of kyQuran.suras) expect(text(kyQuran, s.n).map(a => a[0]), `сура ${s.n}`).toEqual(text(ruQuran, s.n).map(a => a[0]))
  expect(text(kyQuran, 1)[0]![1]).toBe('Ырайымдуу, Мээримдүү Аллахтын аты менен (баштаймын).')
  expect(text(kyQuran, 1)[0]![1]).not.toBe(text(ruQuran, 1)[0]![1])
})
test('отметка имама у кыргызского перевода своя: русская на него не переходит', () => {
  expect(kyQuran.hash).not.toBe(ruQuran.hash)
  expect(kyQuran.approved).toBe(false)
  expect(loadQuran('public', undefined, 'ky')).toBeNull()
})
test('пояснения к кыргызскому переводу не говорят о русском переводчике', () => {
  const about = kyQuran.about.map(a => a.title + a.text).join(' ')
  expect(about).not.toMatch(/Абу Адель|русск/i)
  expect(about).toContain('Хакимов')
})

/** Запускает сценарий первой отрисовки с подставленным адресом и сохранённым языком. */
function boot(script: string, pathname: string, lang?: string) {
  let went: string | null = null
  const location = {pathname, search: '?q=1', hash: '#a', replace: (to: string) => { went = to }}
  const localStorage = {getItem: (k: string) => (k === 'put.v1' ? JSON.stringify({met: true, lang}) : null)}
  const document = {documentElement: {dataset: {}, style: {setProperty() {}}}}
  new Function('location', 'localStorage', 'document', script)(location, localStorage, document)
  return went
}
test('выбранный язык помнится: русская сборка уводит на кыргызскую и наоборот, без петель', async () => {
  const {bootFor} = await import('@/progress/boot')
  expect(bootScript).toBe(bootFor('ru'))
  expect(boot(bootFor('ru'), '/namaz/', 'ky')).toBe('/ky/namaz/?q=1#a')
  expect(boot(bootFor('ru'), '/namaz/', 'ru')).toBeNull()
  expect(boot(bootFor('ru'), '/namaz/')).toBeNull()
  expect(boot(bootFor('ky'), '/ky/namaz/', 'ru')).toBe('/namaz/?q=1#a')
  expect(boot(bootFor('ky'), '/ky/', 'ru')).toBe('/?q=1#a')
  expect(boot(bootFor('ky'), '/ky/namaz/', 'ky')).toBeNull()
  expect(boot(bootFor('ky'), '/ky/namaz/')).toBeNull()
})

test('имам отмечает кыргызский перевод отдельно, а перемена одной буквы отметку снимает', () => {
  const root = mkdtempSync(join(tmpdir(), 'put-'))
  cpSync('content', root, {recursive: true})
  expect(approve(root, 'koran-ky', 'Имам', '2027-01-10')).toBe('quran-ky/suras.json')
  expect(loadQuran('public', root, 'ky')).toMatchObject({approved: true, review: {by: 'Имам'}})
  expect(loadQuran('public', root)).toBeNull()
  const file = join(root, 'quran-ky/text/112.json')
  writeFileSync(file, readFileSync(file, 'utf8').replace(/[А-Яа-я]{4}/, 'Абвг'))
  expect(loadQuran('public', root, 'ky')).toBeNull()
})
