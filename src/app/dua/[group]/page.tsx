import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import type {DuaGroup} from '@/content/schema'
import {shelf, shelves} from '@/dua/shelves'
import {t} from '@/i18n/ru'
import {DuaPlayer} from '@/ui/DuaPlayer'

type Props = {params: Promise<{group: string}>}
export const dynamicParams = false
/** Пока проверенных дуа нет, адрес ведёт на «не найдено», см. страницу урока. */
export const generateStaticParams = () => { const on = shelves(loadContent(config.mode).duas).map(({group}) => ({group: group as string})); return on.length ? on : [{group: 'net'}] }
export const generateMetadata = async ({params}: Props): Promise<Metadata> => ({title: t.dua.groups[(await params).group as DuaGroup]})
export default async function DuaGroupPage({params}: Props) {
  const group = (await params).group as DuaGroup, all = loadContent(config.mode), rows = shelf(all.duas, group)
  if (!rows.length) notFound()
  const books = all.books.filter(b => rows.some(d => d.sources.some(s => s.kind === 'book' && s.bookId === b.id)))
  return <DuaPlayer group={group} rows={rows.map(d => ({...d, sources: plain(d.sources)}))} books={books} quran={!!loadQuran(config.mode)} />
}
