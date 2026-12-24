import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {t} from '@/i18n/ru'
import {StageTestPlayer} from '@/ui/StageTestPlayer'

type Props = {params: Promise<{stage: string}>}
export const dynamicParams = false
const find = async ({params}: Props) => { const {stage} = await params; return loadContent(config.mode).tests.find(x => x.stage === stage) }
/** Пока проверенных вопросов нет, адрес ведёт на «не найдено», см. страницу урока. */
export const generateStaticParams = () => { const all = loadContent(config.mode).tests.map(({stage}) => ({stage: stage as string})); return all.length ? all : [{stage: 'net'}] }
export const generateMetadata = async (props: Props): Promise<Metadata> => { const x = await find(props); return {title: x && t.test.title(t.stages[x.stage])} }
export default async function TestPage(props: Props) {
  const test = await find(props)
  if (!test) notFound()
  const {books, art} = loadContent(config.mode)
  return <StageTestPlayer quran={!!loadQuran(config.mode)} test={plain(test)} books={books} cub={art['hero-cub']} />
}
