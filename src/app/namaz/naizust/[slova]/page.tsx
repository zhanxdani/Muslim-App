import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {siteWords} from '@/content/learn'
import {siteContent} from '@/content/site'
import {t} from '@/i18n/ru'
import {LearnPlayer} from '@/ui/learn/LearnPlayer'

type Props = {params: Promise<{slova: string}>}
export const dynamicParams = false
const find = async ({params}: Props) => { const {slova} = await params, all = siteWords(); return {all, one: all?.items.find(w => w.id === slova)} }
/** Пока имам не проверил тексты, адрес ведёт на «не найдено», см. страницу урока. */
export const generateStaticParams = () => siteWords()?.items.map(w => ({slova: w.id})) ?? [{slova: 'net'}]
export const generateMetadata = async (props: Props): Promise<Metadata> => { const {one} = await find(props); return {title: one && `${one.title}: ${t.learn.fromLesson.toLowerCase()}`} }
export default async function LearnWordsPage(props: Props) {
  const {all, one} = await find(props)
  if (!all || !one) notFound()
  const {id, title, pose, group, href, quran, parts} = one, art = Object.fromEntries(Object.entries(siteContent().art).filter(([x]) => pose && x.startsWith(`pose-${pose}-`)))
  return <LearnPlayer key={id} piece={{kind: 'words', id, name: title, pose, witr: group === 'witr', art, quran, open: href}} ayahs={parts} approved={all.approved} review={all.review} />
}
