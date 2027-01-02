import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {siteLearn} from '@/content/learn'
import {t} from '@/i18n/ru'
import {glued} from '@/quran/translit'
import {LearnPlayer} from '@/ui/learn/LearnPlayer'

type Props = {params: Promise<{sura: string}>}
export const dynamicParams = false
const find = async ({params}: Props) => { const {sura} = await params, all = siteLearn(); return {all, one: all?.suras.find(s => String(s.info.n) === sura)} }
/** Пока имам не проверил тексты, адрес ведёт на «не найдено», см. страницу урока. */
export const generateStaticParams = () => siteLearn()?.suras.map(s => ({sura: String(s.info.n)})) ?? [{sura: 'net'}]
export const generateMetadata = async (props: Props): Promise<Metadata> => { const {one} = await find(props); return {title: one && `${one.info.name}: ${t.learn.title.toLowerCase()}`} }
export default async function LearnSuraPage(props: Props) {
  const {all, one} = await find(props)
  if (!all || !one) notFound()
  // с «Бисмиллях» начинают каждую суру, в аль-Фатихе это первый аят
  const first = all.suras.find(s => s.info.n === 1), basmala = one.info.n !== 1 && first ? {arabic: first.text[0]![0], reading: glued(first.words[0]!)} : null
  return <LearnPlayer key={one.info.n} piece={{kind: 'sura', id: String(one.info.n), name: one.info.name, arabic: one.info.arabic, means: one.info.means, open: `/koran/sura/?s=${one.info.n}`}} ayahs={one.text.map(([arabic, sense, notes], i) => ({arabic, sense, notes, words: one.words[i]!}))} basmala={basmala} approved={all.approved} review={all.review} />
}
