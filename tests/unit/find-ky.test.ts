import {expect, test} from 'vitest'
import {loadContent} from '@/content/load'
import {aboutFast} from '@/content/schema'
import {findArticles} from '@/wiki/search'

const {articles, answers, duas} = loadContent('preview', undefined, 'ky')
const wiki = (q: string) => findArticles(q, articles, 'ky').map(a => a.id)
const fast = (q: string) => findArticles(q, aboutFast(answers).map(a => ({id: a.id, title: a.q, also: a.also, lead: `${a.short} ${a.body}`})), 'ky').map(a => a.id)
const dua = (q: string) => findArticles(q, duas.map(d => ({id: d.id, title: d.title, also: d.also ?? [], lead: d.when})), 'ky').map(a => a.id)
/** Нужный ответ стоит среди первых трёх: дальше человек обычно не листает. */
const top = (found: string[], id: string, q: string) => expect(found.slice(0, 3), q).toContain(id)

test('кыргызское слово находится с любым окончанием', () => {
  for (const q of ['даарат', 'дааратты', 'дааратка', 'даараттын', 'даараттан']) top(wiki(q), 'omovenie', q)
  for (const q of ['зекет', 'зекетти', 'зекеттин']) top(wiki(q), 'zakyat', q)
  for (const q of ['периштелер', 'периштелерге', 'периште']) top(wiki(q), 'angely', q)
  for (const q of ['чочко', 'чочконун эти']) top(wiki(q), 'eda', q)
  for (const q of ['ата-энем', 'ата-энеге']) top(wiki(q), 'roditeli', q)
})
test('короткое слово целиком важнее, чем начало другого слова', () => {
  top(wiki('суу жок'), 'tayammum-bez-vody', 'суу жок')
  expect(wiki('суу')).not.toContain('sunna')
  top(wiki('кан'), 'chto-narushaet-omovenie', 'кан')
  top(dua('жаан'), 'dua-dozhd', 'жаан')
})
test('вопрос целиком понятен: служебные слова и окончания вопроса не мешают', () => {
  for (const [q, id] of [['орозодо тиш жууса болобу', 'post-zubnaya-pasta'], ['орозо кармаганда ийне салса болобу?', 'post-ukol'], ['унутуп тамак жедим', 'post-zabyl']] as const) top(fast(q), id, q)
  for (const [q, id] of [['намаз деген эмне', 'namaz'], ['даарат эмнеден бузулат', 'chto-narushaet-omovenie'], ['гусул кантип алынат', 'polnoe-omovenie']] as const) top(wiki(q), id, q)
})
test('буквы ө, ү, ң пишут и русскими о, у, н', () => {
  expect(dua('үй')).toEqual(dua('уй'))
  for (const q of ['өлүм', 'олум', 'олумдон']) top(dua(q), 'dua-poterya', q)
  for (const q of ['көрүстөн', 'корустон', 'корустондо']) top(dua(q), 'dua-kladbische', q)
})
test('русские слова тоже находят кыргызские тексты', () => {
  for (const [q, id] of [['омовения', 'omovenie'], ['свинина', 'eda'], ['закят', 'zakyat']] as const) top(wiki(q), id, q)
  top(dua('болезнь'), 'dua-bol', 'болезнь')
  top(fast('укол'), 'post-ukol', 'укол')
})
test('незнакомое слово ничего не находит, пустой запрос показывает всё', () => {
  for (const q of ['велосипед', 'футбол', '?', '🙂']) expect(wiki(q), q).toEqual([])
  expect(wiki('')).toHaveLength(articles.length)
  // одни служебные слова: ищем их как есть и не падаем
  expect(Array.isArray(wiki('эмне үчүн'))).toBe(true)
})
