import type {Article} from '@/content/schema'
import {fold} from '@/quran/search'

/** То, что нужно списку: сами статьи в страницу списка не попадают. */
export type Row = Pick<Article, 'id' | 'title' | 'also' | 'lead'>

const SMALL = new Set('а без в во для до за и из или как к ко ли мне можно на надо не нужно о об от по почему при про с со такое такой такая у что чем это зачем когда'.split(' '))
const ENDING = /(ами|ями|ого|его|ому|ему|ими|ыми|ов|ев|ей|ам|ям|ах|ях|ом|ем|ой|ый|ий|их|ых)$/, VOWELS = /[аеёиоуыэюяьй]+$/
/** Слово без падежного окончания: «омовения» и «омовением» ищут одно и то же. */
function stem(w: string): string {
  const cut = (s: string, r: RegExp) => { const x = s.replace(r, ''); return x.length < 3 ? s : x }
  return cut(w.length > 4 ? cut(w, ENDING) : w, VOWELS)
}
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean)

/** Каждое слово запроса должно найтись. Выше стоят статьи, где оно в названии, потом в близких словах, потом в кратком ответе. */
export function findArticles<T extends Row>(query: string, all: T[]): T[] {
  const typed = words(query), asked = typed.filter(w => !SMALL.has(w)), need = (asked.length ? asked : typed).map(w => fold(stem(w))).filter(Boolean)
  // одни знаки или буквы, которых поиск не знает: искать нечего
  if (!need.length) return query.trim() ? [] : all
  const place = (a: Row) => {
    const places = [a.title, a.also.join(' '), a.lead].map(s => words(s).map(fold))
    return Math.max(...need.map(q => { const i = places.findIndex(ws => ws.some(w => w.startsWith(q))); return i < 0 ? 9 : i }))
  }
  // sort устойчива: при равенстве остаётся порядок энциклопедии
  return all.map(a => ({a, r: place(a)})).filter(x => x.r < 9).sort((x, y) => x.r - y.r).map(x => x.a)
}
