import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {z} from 'zod'
import type {Lang} from '@/i18n/lang'
import type {Ayah} from '@/quran/blocks'
import type {Mode} from './load'
import {contentHash} from './review'
import {Review} from './schema'

const text = z.string().trim().min(1)
const Sura = z.strictObject({n: z.number().int(), name: text, means: text.optional(), arabic: text, place: z.enum(['mecca', 'medina']), also: text.optional()})
const Quran = z.strictObject({id: z.literal('koran'), about: z.array(z.strictObject({title: text, text})).min(1), suras: z.array(Sura).length(114), review: Review})
/** Текст не обрезаем и не правим: он хранится буква в букву, как в источнике. */
const Ayahs = z.array(z.tuple([z.string().min(1), z.string().min(1), z.string()])).min(1)

/** means: название по-русски, у сур с именем собственным его нет. pack: номер файла, в котором лежит текст суры. */
export type SuraInfo = z.infer<typeof Sura> & {ayahs: number; pack: number}
/** Короткие пояснения к разделу. */
export type About = {title: string; text: string}
export type Quran = {approved: boolean; review: z.infer<typeof Review>; hash: string; about: About[]; suras: SuraInfo[]; packs: Map<number, Record<number, Ayah[]>>}

/** Соседние короткие суры едут одним файлом: их обычно читают подряд, а телефону проще скачать запас. */
const PACK = 88_000
/** Папка перевода: у каждого языка свои названия, пояснения, перевод и своя отметка имама. */
export const quranDir = (lang: Lang) => (lang === 'ky' ? 'quran-ky' : 'quran')
function read(root: string, lang: Lang): Quran {
  const dir = quranDir(lang), json = (file: string) => JSON.parse(readFileSync(join(root, dir, file), 'utf8')) as unknown
  const parsed = Quran.safeParse(json('suras.json'))
  if (!parsed.success) throw new Error(`${dir}/suras.json:\n${z.prettifyError(parsed.error)}`)
  const {review, ...own} = parsed.data, packs: Quran['packs'] = new Map(), all: Ayah[][] = []
  let pack = 0, size = Infinity
  const suras = own.suras.map((s, i) => {
    if (s.n !== i + 1) throw new Error(`${dir}/suras.json: на месте ${i + 1} стоит сура ${s.n}`)
    const r = Ayahs.safeParse(json(`text/${s.n}.json`))
    if (!r.success) throw new Error(`${dir}/text/${s.n}.json:\n${z.prettifyError(r.error)}`)
    const length = JSON.stringify(r.data).length
    if (size + length > PACK) { pack = s.n; size = 0; packs.set(pack, {}) }
    size += length
    packs.get(pack)![s.n] = r.data
    all.push(r.data)
    return {...s, ayahs: r.data.length, pack}
  })
  // имам отвечает за всё сразу: пояснения, названия, арабский текст, перевод и сноски
  const hash = contentHash({...own, text: all})
  return {approved: review?.hash === hash, review, hash, about: own.about, suras, packs}
}
const ROOT = join(process.cwd(), 'content')
const own: Partial<Record<Lang, Quran>> = {}
/** null: открытая сборка, а перевод имам ещё не подтвердил. */
export function loadQuran(mode: Mode, root = ROOT, lang: Lang = 'ru'): Quran | null {
  // четыре мегабайта: за сборку читаем один раз
  const q = root === ROOT ? (own[lang] ??= read(root, lang)) : read(root, lang)
  return mode === 'public' && !q.approved ? null : q
}
