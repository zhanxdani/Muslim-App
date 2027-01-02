import {config} from '@/config'
import {LANG} from '@/i18n/lang'
import {loadQuran} from './quran'
import {siteContent} from './site'

/** Суры для заучивания вместе с текстом из раздела «Коран». null, пока имам не проверил и то и другое. */
export function siteLearn() {
  const {learn} = siteContent(), quran = loadQuran(config.mode, undefined, LANG)
  if (!learn || !quran) return null
  const suras = learn.suras.map(s => { const info = quran.suras[s.n - 1]!; return {info, lesson: s.lesson, words: s.words, text: quran.packs.get(info.pack)![s.n]!} })
  return {approved: learn.approved && quran.approved, review: learn.review, tips: learn.tips, suras}
}
