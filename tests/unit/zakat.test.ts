import {describe, expect, test} from 'vitest'
import {count, type Have} from '@/zakat/count'
import {camels, cattle, flock, herdText} from '@/zakat/herd'
import {format, parse, retype} from '@/zakat/number'
import {FOREIGN, moneyFor, newer, PRICE, priceIn} from '@/zakat/price'
import {t as ky} from '@/i18n/ky'
import {t as ru} from '@/i18n/ru'
import {around} from '@/zakat/year'

const rules = {gold: 85, silver: 595, fineness: 585, part: 40}, price = {gold: 50_000, silver: 600}
const none: Have = {money: 0, gold: [], silver: [], goods: 0, lent: 0, debts: 0}
const sum = (have: Partial<Have>) => count({...none, ...have}, price, rules)
// 85 × 0,585 × 50 000
const NISAB = 2_486_250

describe('нисаб и сороковая часть', () => {
  test('нисаб для денег равен цене 85 граммов золота 585 пробы', () => {
    expect(sum({}).nisab).toBe(NISAB)
  })
  test('ничего не введено: закята нет, до нисаба вся сумма', () => {
    expect(sum({})).toMatchObject({net: 0, by: null, due: 0, left: NISAB, share: 0, metal: null})
  })
  test('ровно нисаб уже считается, на тенге меньше нет', () => {
    expect(sum({money: NISAB})).toMatchObject({by: 'sum', due: 62_157, left: 0, share: 1})
    expect(sum({money: NISAB - 1})).toMatchObject({by: null, due: 0, left: 1})
  })
  test('отдают сороковую часть всей суммы, а не того, что выше нисаба', () => {
    expect(sum({money: 4_000_000}).due).toBe(100_000)
  })
  test('деньги, товар и надёжный долг складываются, свои долги вычитаются', () => {
    expect(sum({money: 1_000_000, goods: 3_000_000, lent: 500_000, debts: 500_000})).toMatchObject({net: 4_000_000, due: 100_000})
  })
  test('долги больше имущества: закята нет, и число не уходит ниже нуля', () => {
    expect(sum({money: 3_000_000, debts: 9_000_000})).toMatchObject({net: 0, due: 0, by: null, share: 0, left: NISAB + 6_000_000})
  })
  test('дробная сумма округляется вверх до целого тенге, ровная не меняется', () => {
    expect(sum({money: 4_000_001}).due).toBe(100_001)
    expect(sum({money: 4_000_040}).due).toBe(100_001)
  })
})
describe('золото и серебро', () => {
  test('цена золота считается по пробе, разные пробы складываются', () => {
    expect(sum({gold: [{grams: 10, fineness: 585}, {grams: 10, fineness: 750}]}).rows.gold).toBeCloseTo(667_500)
  })
  test('одно золото меряют граммами: 85 граммов любой пробы, это нисаб', () => {
    expect(sum({gold: [{grams: 85, fineness: 500}]})).toMatchObject({by: 'gold', due: 53_125})
    expect(sum({gold: [{grams: 84, fineness: 999}]})).toMatchObject({by: null, due: 0, left: 1, metal: {kind: 'gold', grams: 84, of: 85}})
  })
  test('золото вместе с деньгами складывают по цене', () => {
    expect(sum({gold: [{grams: 60, fineness: 585}], money: 1_000_000})).toMatchObject({by: 'sum', net: 2_755_000})
    expect(sum({gold: [{grams: 10, fineness: 585}], money: 1_000_000})).toMatchObject({by: null, metal: null})
  })
  test('долг сначала гасят деньгами, остаток уменьшает золото', () => {
    // 100 г по 29 250 ₸: долг в 20 граммов оставляет 80, это меньше 85
    expect(sum({gold: [{grams: 100, fineness: 585}], money: 100_000, debts: 685_000})).toMatchObject({by: null, metal: {kind: 'gold', grams: 80, of: 85}})
    expect(sum({gold: [{grams: 100, fineness: 585}], debts: 292_500})).toMatchObject({by: 'gold', net: 2_632_500})
  })
  test('одно серебро: 595 граммов', () => {
    expect(sum({silver: [{grams: 595, fineness: 1000}]})).toMatchObject({by: 'silver', due: 8925})
    expect(sum({silver: [{grams: 594, fineness: 925}]})).toMatchObject({by: null, metal: {kind: 'silver', of: 595}})
  })
  test('серебра набрался нисаб: считают и деньги рядом с ним', () => {
    expect(sum({silver: [{grams: 600, fineness: 1000}], money: 40_000})).toMatchObject({by: 'silver', net: 400_000, due: 10_000})
  })
})
describe('скот', () => {
  const rows: [number, number][] = [[40, 1], [121, 2], [201, 3], [400, 4]]
  test('овцы и козы', () => {
    expect([39, 40, 120, 121, 200, 201, 399, 400, 499, 500, 1000].map(n => flock(n, rows, 100))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 10])
  })
  test('коровы: годовалые за тридцать, двухлетние за сорок', () => {
    expect([29, 30, 39, 40, 59, 60, 69, 70, 80, 90, 100, 110].map(n => cattle(n, 30, 40))).toEqual([[], [[1, 0]], [[1, 0]], [[0, 1]], [[0, 1]], [[2, 0]], [[2, 0]], [[1, 1]], [[0, 2]], [[3, 0]], [[2, 1]], [[1, 2]]])
  })
  test('когда подходят два набора, показаны оба', () => {
    expect(cattle(120, 30, 40)).toEqual([[4, 0], [0, 3]])
    expect(cattle(129, 30, 40)).toEqual(cattle(120, 30, 40))
  })
  test('верблюды: строка таблицы, а после неё спрашивают имама', () => {
    const table: [number, string][] = [[5, 'одна овца'], [10, 'две овцы'], [25, 'верблюдица']]
    expect([4, 5, 9, 10, 26].map(n => camels(n, table, 120))).toEqual([null, 'одна овца', 'одна овца', 'две овцы', 'верблюдица'])
    expect(camels(120, table, 120)).toBe('верблюдица')
    expect(camels(121, table, 120)).toBe('ask')
  })
})
describe('день закята по лунному году', () => {
  test('через год: тот же день того же лунного месяца', () => {
    // 1 рамадана 1447 года по календарю Умм аль-Кура, это 18 февраля 2026; следующее 1 рамадана 8 февраля 2027
    expect(around('2026-02-18', '2026-12-24')).toEqual({last: null, next: '2027-02-08', days: 46})
  })
  test('прошло несколько лет: названы прошлый день и ближайший', () => {
    const {last, next, days} = around('2020-01-15', '2026-12-24')
    expect(last! < '2026-12-24' && next > '2026-12-24').toBe(true)
    expect(days).toBeGreaterThan(0)
    const gap = (Date.parse(next) - Date.parse(last!)) / 864e5
    expect(gap).toBeGreaterThanOrEqual(353)
    expect(gap).toBeLessThanOrEqual(356)
  })
  test('день настал сегодня', () => {
    expect(around('2026-02-18', '2027-02-08')).toMatchObject({next: '2027-02-08', days: 0})
  })
  test('тридцатое число в коротком месяце переходит на двадцать девятое', () => {
    for (let i = 0; i < 400; i++) {
      const start = new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10), {next} = around(start, start)
      const gap = (Date.parse(next) - Date.parse(start)) / 864e5
      expect(gap, start).toBeGreaterThanOrEqual(353)
      expect(gap, start).toBeLessThanOrEqual(356)
    }
  })
})
describe('числа', () => {
  test('тысячи разделены неразрывным пробелом', () => {
    expect(format(1234567)).toBe('1\u00a0234\u00a0567')
    expect(format(12.5)).toBe('12,5')
    expect(format(0)).toBe('0')
  })
  test('читает то, что набрал человек', () => {
    expect(['1 000 000', '1\u00a0000', '12,5', '12.5', '', 'абв', ',5'].map(parse)).toEqual([1_000_000, 1000, 12.5, 12.5, 0, 0, 0.5])
  })
  test('пока человек печатает, каретка стоит у той же цифры', () => {
    expect(retype('1234', 4, 0)).toEqual({text: '1\u00a0234', at: 5})
    expect(retype('12\u00a0934\u00a0567', 4, 0)).toEqual({text: '12\u00a0934\u00a0567', at: 4})
    expect(retype('91\u00a0234', 1, 0)).toEqual({text: '91\u00a0234', at: 1})
    expect(retype('', 0, 0)).toEqual({text: '', at: 0})
  })
  test('число голов скота не бывает длиннее пяти цифр', () => {
    expect(retype('1234567', 7, 0, 5)).toEqual({text: '12\u00a0345', at: 6})
  })
  test('вставленная сумма понята так, как её читает человек: копейки не становятся тысячами', () => {
    const paste = (text: string, weight = false) => retype(text, text.length, 2, 12, weight ? 'weight' : 'sum').text.replaceAll('\u00a0', ' ')
    expect(['1 234 567,89 ₸', '1,234,567.89', '1.234.567,89', '2 700 000.00', '53,479.78', '1,234,567', '1.234.567', '12,345', '1.5', '0,125', '1 234 567,891'].map(s => paste(s)))
      .toEqual(['1 234 567,89', '1 234 567,89', '1 234 567,89', '2 700 000,00', '53 479,78', '1 234 567', '1 234 567', '12 345', '1,5', '0,12', '1 234 567,89'])
    expect(['1,234.5', '8.125', '12,5'].map(s => paste(s, true))).toEqual(['1 234,5', '8,12', '12,5'])
  })
  test('в поле без копеек вставленные копейки отброшены', () => {
    expect(retype('40,00', 5, 0, 5, 'sum').text).toBe('40')
    expect(retype('1 234,56 ₸', 10, 0, 12, 'sum').text).toBe('1\u00a0234')
  })
  test('лишнее не печатается: буквы, вторая запятая, минус, ведущие нули', () => {
    expect(retype('-12а', 4, 0).text).toBe('12')
    expect(retype('12,5,7', 6, 2).text).toBe('12,57')
    expect(retype('12.5', 4, 2)).toEqual({text: '12,5', at: 4})
    expect(retype('12,345', 6, 2).text).toBe('12,34')
    expect(retype('007', 3, 0).text).toBe('7')
    expect(retype('0,5', 3, 2).text).toBe('0,5')
    expect(retype('9'.repeat(30), 30, 0).text.replace(/\D/g, '')).toHaveLength(12)
  })
})
describe('цена золота', () => {
  test('встроенная цена с датой', () => {
    expect(PRICE).toMatchObject({gold: 53479.78, date: '2026-12-24'})
  })
  test('ответ сервера принимается, только если он похож на цену и новее', () => {
    expect(newer(PRICE, {gold: 54_000.5, date: '2026-12-25'})).toMatchObject({gold: 54_000.5, date: '2026-12-25', silver: PRICE.silver})
    for (const bad of [null, {}, 'нет', {gold: '54000', date: '2026-12-25'}, {gold: -1, date: '2026-12-25'}, {gold: 5, date: '2026-12-25'}, {gold: 9e9, date: '2026-12-25'}, {gold: 54_000, date: 'вчера'}, {gold: 54_000, date: '2026-12-23'}]) expect(newer(PRICE, bad), JSON.stringify(bad)).toBe(PRICE)
  })
  test('цена из далёкого будущего не принимается: иначе она осталась бы навсегда', () => {
    const now = Date.parse('2026-12-26T10:00:00Z')
    expect(newer(PRICE, {gold: 54_000, date: '2027-06-01'}, now)).toBe(PRICE)
    expect(newer(PRICE, {gold: 54_000, date: '2026-12-26'}, now)).toMatchObject({gold: 54_000, silver: PRICE.silver, date: '2026-12-26'})
  })
})
describe('сомы и тенге', () => {
  test('цена в сомах: цена банка в тенге делится на курс сома, в тенге она как у банка', () => {
    const now = {gold: 53_479.78, silver: 630, date: '2026-12-24', rates: {...PRICE.rates, kgs: 5.28, eur: 493.19, uzs: .0384}}
    expect(priceIn(now, 'kgs')).toEqual({gold: 10_128.75, silver: 119.32})
    expect(priceIn(now, 'kzt')).toEqual({gold: 53_479.78, silver: 630})
    expect(priceIn(now, 'eur')).toEqual({gold: 108.44, silver: 1.28})
    expect(priceIn(now, 'uzs').gold).toBeCloseTo(1_392_702.6, 0)
  })
  test('способ даёт почти то же, что назвал муфтият Кыргызстана 18 февраля 2026 года: 8500 сомов за грамм 585-й пробы', () => {
    const {gold} = priceIn({gold: 77_543.67, silver: 1, date: '2026-02-18', rates: {...PRICE.rates, kgs: 5.6}}, 'kgs')
    expect(Math.abs(gold * 0.585 - 8500) / 8500).toBeLessThan(0.06)
  })
  test('по умолчанию сомы, дальше деньги страны; своих в списке банка нет: евро в Европе, доллары дальше', () => {
    expect([null, 'kg', 'kz', 'ru', 'uz', 'tr', 'de', 'gb', 'pl', 'rs', 'br'].map(moneyFor)).toEqual(['kgs', 'kgs', 'kzt', 'rub', 'uzs', 'try', 'eur', 'gbp', 'pln', 'eur', 'usd'])
  })
  test('у каждых денег есть имя на двух языках и знак', () => {
    for (const m of ['kzt', ...FOREIGN] as const) expect([ru.zakat.moneys[m], ky.zakat.moneys[m], ru.zakat.unit[m]].every(Boolean), m).toBe(true)
  })
  test('курс приходит вместе с ценой, нелепый или пропавший не сбивает прежний', () => {
    const day = (kgs?: unknown) => newer(PRICE, {gold: 54_000, date: '2026-12-25', rates: {kgs}}, Date.parse('2026-12-25T12:00:00Z'))
    expect(day(5.4)).toMatchObject({gold: 54_000, rates: {kgs: 5.4, usd: PRICE.rates.usd}})
    for (const bad of [undefined, null, '5.4', 0, -5, 0.5, 60, NaN]) expect(day(bad), String(bad)).toMatchObject({gold: 54_000, rates: {kgs: PRICE.rates.kgs}})
  })
  test('слово «сом» стоит в нужной форме', () => {
    expect([1, 2, 5, 21, 105_000, 1_000.4].map(n => ru.zakat.sum(n, 'kgs').replace(/\u00a0/g, ' '))).toEqual(['1 сом', '2 сома', '5 сомов', '21 сом', '105 000 сомов', '1 000 сомов'])
    expect(ru.zakat.exact(10_128.75, 'kgs').replace(/\u00a0/g, ' ')).toBe('10 128,75 сома')
    expect([ru.zakat.sum(105_000, 'kzt'), ky.zakat.sum(105_000, 'kzt'), ky.zakat.sum(105_000, 'kgs'), ky.zakat.exact(119.32, 'kgs')].map(s => s.replace(/\u00a0/g, ' '))).toEqual(['105 000 ₸', '105 000 ₸', '105 000 сом', '119,32 сом'])
  })
})
describe('что показать о закяте со скота', () => {
  const names = ['Телёнок старше года', 'Телёнок старше двух лет'] as const
  test('набор одной строкой, число только когда голов больше одной', () => {
    expect(herdText([[1, 0]], names)).toBe('Телёнок старше года')
    expect(herdText([[2, 0]], names)).toBe('Телёнок старше года × 2')
    expect(herdText([[1, 1]], names)).toBe('Телёнок старше года и телёнок старше двух лет')
  })
  test('подходят несколько наборов: до трёх названы все, дальше только крайние', () => {
    expect(herdText(cattle(120, 30, 40), names)).toBe('Телёнок старше года × 4 или телёнок старше двух лет × 3')
    expect(herdText(cattle(99_999, 30, 40), names).split(' или ')).toHaveLength(2)
  })
})
