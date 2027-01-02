import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {config} from '@/config'
import {learnAt} from '@/content/learn'
import {siteContent} from '@/content/site'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {PrayerPlayer} from '@/ui/PrayerPlayer'

type Props = {params: Promise<{id: string}>}
export const dynamicParams = false
const find = async ({params}: Props) => { const {id} = await params; return siteContent().guides.find(g => g.id === id) }
/** Пока проверенных намазов нет, адрес ведёт на «не найдено», см. страницу урока. */
export const generateStaticParams = () => { const ids = siteContent().guides.map(({id}) => ({id: id as string})); return ids.length ? ids : [{id: 'net'}] }
export const generateMetadata = async (props: Props): Promise<Metadata> => ({title: (await find(props))?.title})
export default async function PrayerPage(props: Props) {
  const guide = await find(props)
  if (!guide) notFound()
  const {art, books, duas} = siteContent(), poses = new Set(guide.steps.map(s => s.pose)), at = learnAt()
  const learn = Object.fromEntries(guide.steps.flatMap(s => { const to = at(s.arabic); return to ? [[s.id, to.href]] : [] }))
  return <PrayerPlayer learn={learn} after={duas.some(d => d.places.some(p => p.group === 'after'))} quran={!!loadQuran(config.mode)} guide={plain(guide)} books={books} art={Object.fromEntries(Object.entries(art).filter(([id]) => poses.has(id.split('-')[1] as never)))} />
}
