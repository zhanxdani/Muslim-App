import {readFileSync} from 'node:fs'
import {expect, test} from 'vitest'
import {loadContent} from '@/content/load'
import {glued, read} from '@/quran/translit'

const arabic = (n: number) => (JSON.parse(readFileSync(`content/quran/text/${n}.json`, 'utf8')) as unknown[]).map(a => (Array.isArray(a) ? a[0] : a) as string)
const bare = (s: string) => s.toLowerCase().replace(/[.,]/g, '')
const line = (n: number, a: number) => bare(glued(read(arabic(n)[a - 1]!, `${n}:${a}`)))

test('правила повторяют чтение сур, которое уже стоит в уроках и намазах', () => {
  const {guides, duas} = loadContent('preview'), step = (id: string) => guides[0]!.steps.find(s => s.id === id)!
  const dua = (id: string) => duas.find(d => d.id === id)!.translit.replace(/^Бисмилляяхир.*\n/, '')
  expect(line(1, 1)).toBe(bare(guides[0]!.steps.find(s => s.translit.includes('Бисмилляяхир-рахм'))!.translit.match(/Бисмилляяхир\S+/)![0]))
  expect(arabic(1).slice(1).map((_, i) => line(1, i + 2))).toEqual(step('r1-fatiha').translit.split('\n').map(bare))
  for (const [n, text] of [[108, step('r1-sura').translit], [112, dua('dua-ihlyas')], [113, dua('dua-falyak')], [114, dua('dua-nas')]] as const)
    expect(arabic(n).map((_, i) => line(n, i + 1)), `сура ${n}`).toEqual(text.split('\n').map(bare))
})
test('слова читают слитно там, где их соединяет арабский текст', () => {
  expect(line(108, 1)).toBe('иннаа атайнаакаль-каусар')
  expect(line(107, 4)).toBe('фавейлюль-лиль-мусаллиин')
  expect(line(111, 1)).toBe('таббат ядаа абии ляхабив-ва табб')
  expect(line(111, 5)).toBe('фии джиидихаа хаблюм-мим-масад')
  expect(line(110, 2)).toBe('ва раайтан-нааса ядхулууна фии диинилляяхи афвааджаа')
  expect(line(109, 4)).toBe('ва ляя ана аабидум-маа абаттум')
  expect(line(106, 3)).toBe('фальяабудуу рабба хаазаль-бейт')
})
test('на каждое арабское слово приходится своя часть', () => {
  for (const n of [1, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114]) for (const [i, a] of arabic(n).entries()) expect(read(a, `${n}:${i + 1}`)).toHaveLength(a.split(' ').length)
})
test('незнакомый знак останавливает работу', () => {
  expect(() => read('قَ٪', '1:1')).toThrow('U+66a')
})
