import {mkdtempSync, mkdirSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'

const src = [{kind: 'quran', sura: 5, aya: '6'}]
export const card = (n: number) => ({id: `c${n}`, title: `Карточка ${n}`, body: 'Текст', sources: src})
export const question = (n: number) => ({id: `q${n}`, prompt: 'Вопрос?', options: ['Да', 'Нет'], answer: 0, explain: 'Потому что', sources: src})
export const lesson = () => ({
  id: 'purity-02', stage: 'purity', order: 2, title: 'Урок', minutes: 4, madhhab: 'hanafi', lang: 'ru',
  cards: [1, 2, 3, 4].map(card), questions: [1, 2, 3].map(question), review: null as unknown,
})
export const guide = () => ({
  id: 'fajr', title: 'Утренний намаз', rakats: 2, review: null as unknown,
  steps: [{id: 's1', rakat: 1, title: 'Такбир', pose: 'takbir', arabic: 'اللَّهُ أَكْبَرُ', translit: 'Аллаху акбар', translation: 'Аллах превыше всего', repeat: 1, note: 'Поднимите руки', sources: src}],
})
/** Пишет папку content/ во временное место и возвращает её путь. */
export function contentDir(files: Record<string, unknown>) {
  const root = mkdtempSync(join(tmpdir(), 'put-'))
  const all: Record<string, unknown> = {'books.json': [], 'assets.json': [], ...files}
  for (const [name, data] of Object.entries(all)) {
    mkdirSync(dirname(join(root, name)), {recursive: true})
    writeFileSync(join(root, name), typeof data === 'string' ? data : JSON.stringify(data))
  }
  return root
}
const part = (title: string) => ({title, body: 'Текст', sources: src})
export const article = () => ({
  id: 'omovenie', group: 'purity', order: 1, title: 'Омовение', also: ['дәрет', 'тахарат'], lead: 'Короткий ответ', madhhab: 'hanafi', lang: 'ru',
  what: part('Что это'), how: part('Как'), why: part('Почему'), proof: {ayah: {sura: 5, aya: '6', arabic: 'يَا أَيُّهَا', translation: 'О вы, которые уверовали!'}},
  others: undefined as unknown, lessons: ['purity-02'], see: [] as string[], review: null as unknown,
})
export const fatwa = {kind: 'fatwa', title: 'Вопросы о посте', url: 'https://www.muftyat.kz/ru/articles/1/', quote: 'не нарушает пост'}
export const answer = () => ({
  id: 'post-zabyl', group: 'food', order: 1, q: 'Забыл и поел', verdict: 'ok', short: 'Пост продолжается', body: 'Перестаньте есть, как только вспомнили.', also: ['по забывчивости'],
  sources: [...src, fatwa], madhhab: 'hanafi', lang: 'ru', review: null as unknown,
})
export const dua = () => ({id: 'dua-iftar', places: [{group: 'ramadan', order: 1}] as object[], title: 'Перед ифтаром', when: 'Когда сел', arabic: 'ذَهَبَ الظَّمَأُ', translit: 'Захаба з-замау', translation: 'Прошла жажда', sources: src, lang: 'ru', review: null as unknown})
/** Правила закята: числа и подсказки, которые проверяет имам. */
export const zakat = () => ({
  id: 'zakyat-raschet', madhhab: 'hanafi', lang: 'ru', review: null as unknown,
  nisab: {gold: 85, silver: 595, fineness: 585, part: 40, text: 'Нисаб', sources: src},
  fields: ['money', 'gold', 'silver', 'goods', 'lent', 'debts'].map(id => ({id, title: id, hint: 'Подсказка', sources: src})),
  skip: {title: 'Не считайте', points: ['Дом', 'Одежду'], sources: src},
  year: {text: 'Лунный год', sources: src},
  herd: {
    text: 'Скот на пастбище', horses: 'Лошади', camels: {rows: [[5, 'одна овца'], [25, 'верблюдица']], last: 120, over: 'Спросите имама'}, sheep: {name: 'Овца', note: 'Вместе с козами', rows: [[40, 1], [121, 2]], step: 100}, cattle: {names: ['Телёнок', 'Постарше'], note: 'Вместе с быками', one: 30, two: 40},
    pay: 'Можно деньгами', sources: src,
  },
  give: {yes: ['Бедным', 'Должникам'], no: ['Родителям', 'Детям'], how: ['Решите в сердце', 'Отдайте'], sources: src},
})
