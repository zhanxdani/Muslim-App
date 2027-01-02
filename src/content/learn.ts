import {config} from '@/config'
import {LANG} from '@/i18n/lang'
import {loadQuran} from './quran'
import {siteContent} from './site'
import {spell} from './words'

/** Суры для заучивания вместе с текстом из раздела «Коран». null, пока имам не проверил и то и другое. */
export function siteLearn() {
  const {learn} = siteContent(), quran = loadQuran(config.mode, undefined, LANG)
  if (!learn || !quran) return null
  const suras = learn.suras.map(s => { const info = quran.suras[s.n - 1]!; return {info, lesson: s.lesson, words: s.words, text: quran.packs.get(info.pack)![s.n]!} })
  return {approved: learn.approved && quran.approved, review: learn.review, tips: learn.tips, suras}
}

/** Слова намаза для заучивания. null, пока имам не проверил их и сам намаз. */
export function siteWords() {
  const {words, guides, duas} = siteContent()
  return words ? {approved: words.approved, review: words.review, lessons: words.lessons, items: spell(words, guides, duas)} : null
}
/** Где учат то, что говорят на этом шаге намаза: слова или суру. Со второго ракаата перед аль-Фатихой стоит басмала. */
export function learnAt() {
  const words = siteWords()?.items ?? [], suras = siteLearn()?.suras ?? [], one = (s: string) => s.replace(/\s+/g, ' ')
  const said = new Map(words.map(w => [w.parts.map(p => p.arabic).join(' '), {href: `/namaz/naizust/${w.id}/`, id: w.id, of: w.parts.length}]))
  for (const s of suras) for (const from of s.info.n === 1 ? [0, 1] : [0]) said.set(s.text.slice(from).map(a => a[0]).join(' '), {href: `/koran/naizust/${s.info.n}/`, id: String(s.info.n), of: s.text.length})
  return (arabic: string) => said.get(one(arabic))
}
