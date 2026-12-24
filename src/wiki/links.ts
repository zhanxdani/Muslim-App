import type {Article} from '@/content/schema'

export type Ref = {id: string; title: string}
type Here = {lessons: Ref[]; articles: Ref[]; guides: {id: string}[]; quran?: boolean; zakat?: unknown}

export const articleUrl = (id: string) => `/enciklopediya/${id}/`
const DUA = {href: '/dua/', label: 'Открыть раздел «Дуа и зикр»'}
const RAMADAN = {href: '/ramadan/', label: 'Открыть раздел «Рамадан»'}
/** Статьи, после которых человеку пригодится готовый экран сайта. Сами слова намаза лежат там, в статье их нет. */
export const TOOLS: Record<string, {href: string; label: string}> = {
  namaz: {href: '/namaz/', label: 'Намаз по шагам'},
  rakaat: {href: '/namaz/fajr/', label: 'Фаджр по шагам'},
  fatiha: {href: '/namaz/fajr/#r1-fatiha', label: 'Аль-Фатиха русскими буквами'},
  vitr: {href: '/namaz/witr/#r3-qunut', label: 'Дуа кунут: слова и перевод'},
  'vremya-namaza': {href: '/vremya/', label: 'Время намаза сегодня'},
  'chto-takoe-koran': {href: '/koran/', label: 'Открыть Коран'},
  post: RAMADAN, 'vospolnenie-posta': RAMADAN, 'noch-kadyr': RAMADAN, taravih: RAMADAN, 'oraza-ayt': RAMADAN,
  dua: DUA, zikr: DUA,
  kibla: {href: '/kibla/', label: 'Найти киблу'},
  zakyat: {href: '/zakyat/', label: 'Посчитать закят'},
}
const ref = ({id, title}: Ref): Ref => ({id, title})
const pick = (ids: string[], all: Ref[]) => ids.flatMap(id => all.filter(x => x.id === id).map(ref))
const works = (href: string, {guides, quran, zakat}: Here) => href === '/koran/' ? !!quran : href === '/zakyat/' ? !!zakat : !href.startsWith('/namaz/') || (href === '/namaz/' ? guides.length > 0 : guides.some(g => href.startsWith(`/namaz/${g.id}/`)))

/** Что стоит рядом со статьёй. На открытом сайте часть уроков и статей ещё ждёт имама, ссылок на них нет. */
export function around(a: Pick<Article, 'id' | 'lessons' | 'see'>, here: Here) {
  const tool = TOOLS[a.id]
  return {lessons: pick(a.lessons, here.lessons), see: pick(a.see, here.articles), tools: tool && works(tool.href, here) ? [tool] : []}
}
/** Статьи, написанные по этому уроку. */
export const articlesOf = (lesson: string, articles: (Ref & Pick<Article, 'lessons'>)[]) => articles.filter(a => a.lessons.includes(lesson)).map(ref)
