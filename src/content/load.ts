import {createHash} from 'node:crypto'
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {join, relative} from 'node:path'
import {z} from 'zod'
import type {Lang} from '@/i18n/lang'
import {contentHash, isApproved} from './review'
import {Answer, ANSWER_GROUPS, Article, articleSources, Asset, Book, cardArt, Dua, GROUPS, Lesson, poseArt, PRAYERS, PrayerGuide, STAGES, StageTest, Zakat, zakatParts, type Source} from './schema'

export type Mode = 'preview' | 'public'
export type Marked<T> = T & {approved: boolean}
export type Entry = {id: string; file: string; approved: boolean}

const ROOT = join(process.cwd(), 'content')

function read<T>(schema: z.ZodType<T>, root: string, file: string): T {
  const where = relative(root, file)
  let data: unknown
  try { data = JSON.parse(readFileSync(file, 'utf8')) } catch (e) { throw new Error(`${where}: ${(e as Error).message}`) }
  const r = schema.safeParse(data)
  if (!r.success) throw new Error(`${where}:\n${z.prettifyError(r.error)}`)
  return r.data
}
function jsonFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir, {recursive: true, encoding: 'utf8'}).filter(f => f.endsWith('.json')).sort().map(f => join(dir, f))
}
const byStage = (a: {stage: string}, b: {stage: string}) => STAGES.indexOf(a.stage as never) - STAGES.indexOf(b.stage as never)

/**
 * lang: на каком языке уроки и проверки ступеней. Перевод лежит в своей папке (content/ky) под теми же номерами
 * и ждёт своей отметки имама. Статьи, намазы, ответы и дуа пока одни на все языки.
 */
export function loadContent(mode: Mode, root = ROOT, lang: Lang = 'ru') {
  return build(mode, root, lang, lang === 'ru' ? null : build('preview', root, 'ru', null).hashes)
}
/** written: отпечатки русских уроков. Статьи написаны по ним, и их отметка считается по ним на любом языке. */
function build(mode: Mode, root: string, lang: Lang, written: Map<string, string> | null) {
  const skipped: string[] = [], entries: Entry[] = []
  const own = (folder: string) => (lang === 'ru' ? folder : `${lang}/${folder}`)
  /** Рисунки вставляются прямо в страницу: так они берут цвета вида. */
  const art: Record<string, string> = {}
  const books = new Map(read(z.array(Book), root, join(root, 'books.json')).map(b => [b.id, b]))
  const assets = read(z.array(Asset), root, join(root, 'assets.json')).map(a => {
    const data = readFileSync(join(root, a.file))
    if (a.kind === 'art') art[a.id] = data.toString('utf8').trim()
    return {...a, approved: a.review?.hash === createHash('sha256').update(data).digest('hex')}
  })
  const assetById = new Map(assets.map(a => [a.id, a]))
  /** Имам ставит отметку по номеру, поэтому номера не повторяются нигде. «koran»: весь раздел «Коран». */
  const taken = new Set(['koran', ...assetById.keys()])
  /** Отпечатки текстов, и непроверенных тоже: по урокам считается отметка статьи. */
  const hashes = new Map<string, string>()

  /** Текст годен для открытого сайта, когда проверены он сам, его рисунки и звук, а книги названы имамом. */
  function take<T extends {id: string; review: unknown}>(schema: z.ZodType<T>, folder: string, parts: (x: T) => {sources: Source[]}[], assetIds: (x: T) => string[], basis: (x: T) => string[] = () => []) {
    return jsonFiles(join(root, folder)).flatMap(file => {
      const x = read(schema, root, file), where = relative(root, file)
      if (taken.has(x.id)) throw new Error(`${where}: номер ${x.id} уже занят`)
      taken.add(x.id)
      const usedBooks = parts(x).flatMap(p => p.sources).flatMap(s => (s.kind === 'book' ? [s.bookId] : []))
      for (const b of usedBooks) if (!books.has(b)) throw new Error(`${where}: нет книги «${b}» в books.json`)
      const used = assetIds(x)
      for (const a of used) if (!assetById.has(a)) throw new Error(`${where}: нет рисунка или звука «${a}» в assets.json`)
      for (const l of basis(x)) if (!(written ?? hashes).has(l)) throw new Error(`${where}: нет урока «${l}»`)
      hashes.set(x.id, contentHash(x, [...books.values()]))
      const text = isApproved(x, [...books.values()], basis(x).map(l => (written ?? hashes).get(l)!)) && usedBooks.every(b => books.get(b)!.status === 'approved')
      // отметка на экране относится и к рисункам: имя имама стоит только над тем, что он видел целиком
      const approved = text && used.every(a => assetById.get(a)!.approved)
      entries.push({id: x.id, file: where, approved: text})
      if (mode === 'public' && !approved) { skipped.push(x.id); return [] }
      return [{...x, approved}]
    })
  }

  const lessons = take(Lesson, own('lessons'), l => [...l.cards, ...l.questions], l => l.cards.flatMap(cardArt))
    .sort((a, b) => byStage(a, b) || a.order - b.order)
  for (const l of lessons) if (l.lang !== lang) throw new Error(`урок ${l.id}: язык «${l.lang}», а нужен «${lang}»`)
  const tests = take(StageTest, own('tests'), t => t.questions, () => []).sort(byStage)
  const guides = take(PrayerGuide, 'prayers', g => g.steps, g => [...new Set(g.steps.flatMap(s => [...poseArt(s.pose), ...(s.audioId ? [s.audioId] : [])]))])
    .sort((a, b) => PRAYERS.indexOf(a.id) - PRAYERS.indexOf(b.id))
  const articles = take(Article, 'articles', a => [{sources: articleSources(a)}], a => [a.what, a.how, a.why].flatMap(cardArt), a => a.lessons)
    .sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.order - b.order)
  const known = new Set(entries.filter(e => e.file.startsWith('articles')).map(e => e.id))
  for (const a of articles) for (const s of a.see) if (s === a.id || !known.has(s)) throw new Error(`${a.id}: нет другой статьи «${s}»`)
  const answers = take(Answer, 'answers', a => [a], () => []).sort((a, b) => ANSWER_GROUPS.indexOf(a.group) - ANSWER_GROUPS.indexOf(b.group) || a.order - b.order)
  const duas = take(Dua, 'duas', d => [d], () => [])
  const [zakat] = take(Zakat, 'zakat', zakatParts, () => [])
  const shown = mode === 'public' ? assets.filter(a => a.approved) : assets
  return {lessons, tests, guides, articles, answers, duas, zakat, hashes: written ?? hashes, assets: shown, art: Object.fromEntries(Object.entries(art).filter(([id]) => shown.some(a => a.id === id))), books: [...books.values()], entries, skipped}
}
export type Content = ReturnType<typeof loadContent>
export {contentHash}
