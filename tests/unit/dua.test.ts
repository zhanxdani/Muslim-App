import {expect, test} from 'vitest'
import {loadContent} from '@/content/load'
import {loadQuran} from '@/content/quran'
import {Dua, DUA_GROUPS} from '@/content/schema'
import {quranErrors} from '@/dua/ayat'
import {duaNow} from '@/dua/now'
import {shelf, shelves} from '@/dua/shelves'
import {dua} from './fixtures'

const place = (group: string, order = 1, more = {}) => ({group, order, ...more})
const own = (id: string, places: object[], more = {}) => ({...Dua.parse({...dua(), id, places, ...more}), approved: false})

test('дуа стоит хотя бы на одной полке и на каждой по одному разу', () => {
  expect(Dua.parse(dua()).places).toEqual([{group: 'ramadan', order: 1}])
  expect(() => Dua.parse({...dua(), places: []})).toThrow()
  expect(() => Dua.parse({...dua(), places: [place('sleep'), place('sleep', 2)]})).toThrow()
  expect(() => Dua.parse({...dua(), places: [place('kitchen')]})).toThrow()
  expect(() => Dua.parse({...dua(), places: [place('sleep', 1, {repeat: 1})]})).toThrow()
})
test('на полке слова идут по порядку, число повторений и повод берутся у этой полки', () => {
  const all = [own('b', [place('after', 2, {repeat: 33}), place('sleep', 1, {repeat: 34, when: 'Лёжа в постели'})]), own('a', [place('after', 1)])]
  expect(shelf(all, 'after').map(d => [d.id, d.repeat, d.when])).toEqual([['a', undefined, 'Когда сел'], ['b', 33, 'Когда сел']])
  expect(shelf(all, 'sleep').map(d => [d.id, d.repeat, d.when])).toEqual([['b', 34, 'Лёжа в постели']])
  expect(shelves(all)).toEqual([{group: 'sleep', count: 1}, {group: 'after', count: 2}])
})
test('подсказка следует за днём: утро, день, вечер, ночь', () => {
  const marks: [number, number, number, number, number] = [360, 450, 930, 1080, 1170], at = (h: number, m = 0) => duaNow(h * 60 + m, marks)
  expect([at(6), at(7, 29), at(11, 59)]).toEqual(['morning', 'morning', 'morning'])
  expect([at(12), at(15, 29)]).toEqual(['zikr', 'zikr'])
  expect([at(15, 30), at(18), at(19, 29)]).toEqual(['evening', 'evening', 'evening'])
  expect([at(19, 30), at(23), at(0), at(5, 59)]).toEqual(['sleep', 'sleep', 'sleep', 'sleep'])
})
test('летом иша бывает после полуночи', () => {
  const marks: [number, number, number, number, number] = [180, 300, 1080, 1290, 20]
  expect([duaNow(1400, marks), duaNow(10, marks), duaNow(20, marks), duaNow(179, marks), duaNow(180, marks)]).toEqual(['evening', 'evening', 'sleep', 'sleep', 'morning'])
})
const quran = loadQuran('preview')!
test('строка мусхафа должна быть частью названного аята, перевод тоже', () => {
  const aya = quran.packs.get(quran.suras[19]!.pack)![20]![113]![0], said = aya.slice(aya.indexOf('زِد') - 7)
  const ok = {...dua(), arabic: said, translation: 'Господи мой, увеличь моё знание (которое Ты уже дал мне)!', sources: [{kind: 'quran', sura: 20, aya: '114'}]}
  expect(quranErrors(Dua.parse(ok), quran)).toEqual([])
  expect(quranErrors(Dua.parse({...ok, arabic: said.slice(0, -1) + 'ب'}), quran)).toHaveLength(1)
  expect(quranErrors(Dua.parse({...ok, translation: 'Господи, прибавь мне знаний'}), quran)).toHaveLength(1)
  expect(quranErrors(Dua.parse({...ok, sources: [{kind: 'quran', sura: 20, aya: '113'}]}), quran)).toHaveLength(1)
  // в аяте первая буква удвоена, потому что слилась с предыдущим словом; отдельно от него удвоения нет
  expect(said[1]).toBe('\u0651')
  expect(quranErrors(Dua.parse({...ok, arabic: said[0] + said.slice(2)}), quran)).toEqual([])
  expect(quranErrors(Dua.parse({...ok, arabic: said.replace(/\u0651/g, '')}), quran)).toHaveLength(1)
  // сноски переводчика стоят в разделе «Коран»; у дуа их нет, поэтому нет и номера сноски. Слова при этом те же
  const ky = loadQuran('preview', undefined, 'ky')!, [line, sense] = ky.packs.get(ky.suras[113]!.pack)![114]![3]!
  expect(sense).toContain('[1]')
  const nas = {...dua(), arabic: line, sources: [{kind: 'quran' as const, sura: 114, aya: '4'}]}
  expect(quranErrors(Dua.parse({...nas, translation: sense.replace('[1]', '')}), ky)).toEqual([])
  expect(quranErrors(Dua.parse({...nas, translation: sense.replace('[1]', ' эң')}), ky)).toHaveLength(1)
  // обычные слова хадиса с Кораном не сверяются
  expect(quranErrors(Dua.parse({...dua(), sources: [{kind: 'hadith', collection: 'Сунан Абу Дауда', number: '2357'}]}), quran)).toEqual([])
})

const {duas} = loadContent('preview')
test('каждый аят в дуа совпадает с разделом «Коран» буква в букву', () => {
  expect(duas.flatMap(d => quranErrors(d, quran))).toEqual([])
})
test('полки не пустые, места на них не заняты дважды', () => {
  for (const g of DUA_GROUPS) {
    const orders = duas.flatMap(d => d.places.filter(p => p.group === g).map(p => p.order))
    expect(orders.length, g).toBeGreaterThan(1)
    expect(new Set(orders).size, g).toBe(orders.length)
  }
})
test('у слов из хадиса есть цитата для имама, а русские тексты без арабских букв и латиницы', () => {
  for (const d of duas) {
    for (const s of d.sources) if (s.kind === 'hadith') expect(s.quote, d.id).toBeTruthy()
    for (const x of [d.title, d.when, d.translit, d.translation, d.note ?? '', ...d.places.map(p => p.when ?? '')]) expect(x, d.id).not.toMatch(/[a-z\u0600-\u06ff]/i)
    expect(d.arabic, d.id).not.toMatch(/[а-яёa-z"«».(){}-]/i)
    expect(d.arabic.split('\n').length, `${d.id}: строк произношения столько же`).toBe(d.translit.split('\n').length)
  }
})
