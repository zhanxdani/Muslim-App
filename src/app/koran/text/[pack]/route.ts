import {config} from '@/config'
import {loadQuran} from '@/content/quran'

/** Тексты сур лежат отдельными файлами: страница открывается сразу, а текст докачивается. */
export const dynamic = 'force-static'
export const dynamicParams = false
const packs = () => loadQuran(config.mode)?.packs ?? new Map<number, object>()
/** Пока перевод не проверен, в открытой сборке остаётся один пустой файл: сборке нужен хотя бы один адрес. */
export const generateStaticParams = () => { const ids = [...packs().keys()].map(n => ({pack: `${n}.json`})); return ids.length ? ids : [{pack: 'net.json'}] }
export async function GET(_: Request, {params}: {params: Promise<{pack: string}>}) {
  return Response.json(packs().get(parseInt((await params).pack)) ?? {})
}
