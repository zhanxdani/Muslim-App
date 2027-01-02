import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {config} from '@/config'
import {siteLearn, siteWords} from '@/content/learn'
import {siteContent} from '@/content/site'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {cardArt} from '@/content/schema'
import {LessonPlayer} from '@/ui/LessonPlayer'
import {articlesOf} from '@/wiki/links'

type Props = {params: Promise<{id: string}>}
export const dynamicParams = false
const find = async ({params}: Props) => { const {id} = await params; return siteContent().lessons.find(l => l.id === id) }

/** Когда проверенных уроков ещё нет, сборке всё равно нужен хотя бы один адрес: он ведёт на «не найдено». */
export const generateStaticParams = () => { const ids = siteContent().lessons.map(({id}) => ({id})); return ids.length ? ids : [{id: 'net'}] }
export const generateMetadata = async (props: Props): Promise<Metadata> => ({title: (await find(props))?.title})
export default async function LessonPage(props: Props) {
  const lesson = await find(props)
  if (!lesson) notFound()
  const {art, books, articles} = siteContent(), used = [...lesson.cards.flatMap(cardArt), 'hero-cub']
  const suras = siteLearn()?.suras.filter(s => s.lesson === lesson.id).map(s => s.info.n) ?? []
  return <LessonPlayer learn={suras.length ? (suras.length > 1 ? '/koran/naizust/' : `/koran/naizust/${suras[0]}/`) : siteWords()?.lessons.includes(lesson.id) ? '/namaz/naizust/' : undefined} quran={!!loadQuran(config.mode)} lesson={plain(lesson)} articles={articlesOf(lesson.id, articles)} books={books} art={Object.fromEntries(Object.entries(art).filter(([id]) => used.includes(id)))} />
}
