import {cpSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect, test} from 'vitest'
import {approve} from '../../src/content/approve'
import {loadContent} from '../../src/content/load'
import {loadQuran} from '../../src/content/quran'
import {blocks} from '../../src/quran/blocks'
import {mushaf} from '../../src/quran/mushaf'
import {backTo, parsePlace, sortPlaces} from '../../src/quran/place'
import {findSura} from '../../src/quran/search'

const quran = loadQuran('preview')!
const names = (q: string) => findSura(q, quran.suras).list.map(s => s.name)

test('114 сур, 6236 аятов, каждая сура лежит ровно в одной пачке', () => {
  expect(quran.suras).toHaveLength(114)
  expect(quran.suras.reduce((n, s) => n + s.ayahs, 0)).toBe(6236)
  expect(quran.suras.filter(s => s.place === 'medina')).toHaveLength(28)
  for (const s of quran.suras) expect(quran.packs.get(s.pack)![s.n]).toHaveLength(s.ayahs)
  expect([...quran.packs.values()].flatMap(p => Object.keys(p))).toHaveLength(114)
  // пачки небольшие: одна сура открывается быстро и по слабой сети
  for (const [id, p] of quran.packs) expect(Object.keys(p).length === 1 || JSON.stringify(p).length < 90_000, String(id)).toBe(true)
})
test('аяты в уроках и в разделе «Коран» одни и те же', () => {
  let seen = 0
  for (const l of loadContent('preview').lessons) for (const {ayah} of l.cards) {
    if (!ayah) continue
    const [a, b = a] = ayah.aya.split('-').map(Number)
    const own = quran.packs.get(quran.suras[ayah.sura - 1]!.pack)![ayah.sura]!.slice(a! - 1, b)
    expect(ayah.arabic, `${l.id} ${ayah.sura}:${ayah.aya}`).toBe(own.map(x => x[0]).join('\n'))
    seen++
  }
  expect(seen).toBeGreaterThan(20)
})
test('в открытую сборку Коран попадает только с отметкой имама', () => {
  expect(quran.approved).toBe(false)
  expect(loadQuran('public')).toBeNull()
})
test('отметка имама открывает Коран, а перемена одной буквы её снимает', () => {
  const copy = () => { const root = mkdtempSync(join(tmpdir(), 'put-')); cpSync('content', root, {recursive: true}); return root }
  const root = copy()
  expect(approve(root, 'koran', 'Имам', '2027-01-10')).toBe('quran/suras.json')
  expect(loadQuran('public', root)).toMatchObject({approved: true, review: {by: 'Имам'}})
  for (const file of ['quran/text/112.json', 'quran/suras.json']) {
    const next = mkdtempSync(join(tmpdir(), 'put-'))
    cpSync(root, next, {recursive: true})
    writeFileSync(join(next, file), readFileSync(join(next, file), 'utf8').replace(/[А-Яа-я]{4}/, 'Абвг'))
    expect(loadQuran('public', next), file).toBeNull()
  }
})
test('раскрытые танвины показываются знаками Юникода, остальное не меняется', () => {
  expect(mushaf('هُدٗى غِشَٰوَةٞ شَيۡءٖ')).toBe('هُدࣰى غِشَٰوَةࣱ شَيۡءࣲ')
  const all = [...quran.packs.values()].flatMap(p => Object.values(p)).flat().map(a => a[0]).join('')
  const shown = mushaf(all)
  expect(shown).toHaveLength(all.length)
  expect(shown).not.toMatch(/[\u0656\u0657\u065e]/)
  // числа из документа Юникода L2/17-377 о том же мусхафе
  expect([...'\u08f0\u08f1\u08f2'].map(c => shown.split(c).length - 1)).toEqual([2901, 1807, 1935])
  expect(shown.replace(/[\u08f0-\u08f2]/g, '')).toBe(all.replace(/[\u0656\u0657\u065e]/g, ''))
})
test('общий перевод нескольких аятов показывается один раз, и ничего не теряется', () => {
  const ayahs = quran.packs.get(quran.suras[79]!.pack)![80]!
  const all = blocks(ayahs)
  const b = all.find(b => b.from === 28)!
  expect(b).toMatchObject({from: 28, to: 30})
  expect(b.arabic).toEqual(ayahs.slice(27, 30).map(a => a[0]))
  expect(b.translation).toBe(ayahs[27]![1])
  // у переводчика сноска стоит только в одном из одинаковых переводов
  const same = (s: string) => s.replace(/\[?\d+\]?/g, '').replace(/\s+/g, ' ').trim()
  for (const s of quran.suras) {
    const list = quran.packs.get(s.pack)![s.n]!, bs = blocks(list)
    expect(bs.flatMap(b => b.arabic), s.name).toEqual(list.map(a => a[0]))
    for (const b of bs) for (let n = b.from; n <= b.to; n++) {
      expect(same(list[n - 1]![1]), `${s.n}:${n}`).toBe(same(b.translation))
      if (list[n - 1]![2]) expect(b.notes, `${s.n}:${n}`).toBe(list[n - 1]![2])
    }
  }
})
test.each([
  ['2', 'Аль-Бакара'], ['  бакара ', 'Аль-Бакара'], ['Корова', 'Аль-Бакара'], ['البقرة', 'Аль-Бакара'], ['ясин', 'Йа Син'], ['Йа-син', 'Йа Син'], ['ихлас', 'Аль-Ихляс'], ['Кавсар', 'Аль-Каусар'],
  ['табарак', 'Аль-Мульк'], ['йусуф', 'Юсуф'], ['Пчелы', 'Ан-Нахль'], ['тавба', 'Ат-Тауба'], ['лахаб', 'Аль-Масад'], ['люкман', 'Лукман'], ['114', 'Ан-Нас'], ['ан нас', 'Ан-Нас'],
])('поиск «%s» первым находит %s', (q, name) => { expect(names(q)[0]).toBe(name) })
test('поиск: пустой запрос даёт все суры, чужое слово ничего, номер с аятом ведёт к аяту', () => {
  expect(names('')).toHaveLength(114)
  expect(names('автобус')).toEqual([])
  expect(names('115')).toEqual([])
  expect(findSura('2:255', quran.suras).ayah).toEqual({s: 2, a: 255})
  expect(findSura('2 255', quran.suras).ayah).toEqual({s: 2, a: 255})
  expect(findSura('2:287', quran.suras)).toEqual({list: []})
  expect(findSura('0:1', quran.suras).ayah).toBeUndefined()
})
test('место чтения и обратный адрес не пускают чужое', () => {
  expect(parsePlace('2:255')).toEqual({s: 2, a: 255})
  for (const bad of ['', '2', '0:1', '115:1', 'а:б', '2:0', '2:255:1']) expect(parsePlace(bad), bad).toBeNull()
  expect(sortPlaces(['10:2', '2:255', '2:3'])).toEqual(['2:3', '2:255', '10:2'])
  expect(backTo('urok/faith-01')).toBe('/urok/faith-01/')
  expect(backTo('namaz/fajr/r1-fatiha')).toBe('/namaz/fajr/#r1-fatiha')
  expect(backTo('dua/after/dua-kursi')).toBe('/dua/after/#dua-kursi')
  expect(backTo('kibla')).toBe('/kibla/')
  expect(backTo('koran/naizust')).toBe('/koran/naizust/')
  for (const bad of [null, '', '//evil.example', 'javascript:alert(1)', 'urok/../../x', 'profil']) expect(backTo(bad), String(bad)).toBeNull()
})
test('в списке сур нет пустых и повторных названий', () => {
  const raw = JSON.parse(readFileSync('content/quran/suras.json', 'utf8')) as {suras: {name: string; arabic: string}[]}
  expect(new Set(raw.suras.map(s => s.name)).size).toBe(114)
  expect(new Set(raw.suras.map(s => s.arabic)).size).toBe(114)
})
