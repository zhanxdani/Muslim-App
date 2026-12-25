import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {config} from '@/config'
import {siteContent} from '@/content/site'
import {loadQuran} from '@/content/quran'
import {ArticleView} from '@/ui/Article'
import {around} from '@/wiki/links'

type Props = {params: Promise<{id: string}>}
export const dynamicParams = false
const find = async ({params}: Props) => { const {id} = await params; return siteContent().articles.find(a => a.id === id) }

/** Пока проверенных статей нет, сборке всё равно нужен хотя бы один адрес: он ведёт на «не найдено». */
export const generateStaticParams = () => { const ids = siteContent().articles.map(({id}) => ({id})); return ids.length ? ids : [{id: 'net'}] }
export const generateMetadata = async (props: Props): Promise<Metadata> => { const a = await find(props); return {title: a?.title, description: a?.lead} }
export default async function ArticlePage(props: Props) {
  const article = await find(props)
  if (!article) notFound()
  const all = siteContent(), quran = !!loadQuran(config.mode)
  return <ArticleView article={article} near={around(article, {...all, quran})} books={all.books} art={all.art} quran={quran} />
}
