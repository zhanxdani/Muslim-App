import {createHash} from 'node:crypto'
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {join, relative} from 'node:path'
import {z} from 'zod'
import {contentHash, isApproved} from './review'
import {Asset, Book, Lesson, PRAYERS, PrayerGuide, STAGES, StageTest, type Source} from './schema'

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

export function loadContent(mode: Mode, root = ROOT) {
  const skipped: string[] = [], entries: Entry[] = []
  /** Рисунки вставляются прямо в страницу: так они берут цвета вида. */
  const art: Record<string, string> = {}
  const books = new Map(read(z.array(Book), root, join(root, 'books.json')).map(b => [b.id, b]))
  const assets = read(z.array(Asset), root, join(root, 'assets.json')).map(a => {
    const data = readFileSync(join(root, a.file))
    if (a.kind === 'art') art[a.id] = data.toString('utf8').trim()
    return {...a, approved: a.review?.hash === createHash('sha256').update(data).digest('hex')}
  })
  const assetById = new Map(assets.map(a => [a.id, a]))

  /** Текст годен для открытого сайта, когда проверены он сам, его рисунки и звук, а книги названы имамом. */
  function take<T extends {id: string; review: unknown}>(schema: z.ZodType<T>, folder: string, parts: (x: T) => {sources: Source[]}[], assetIds: (x: T) => string[]) {
    const seen = new Set<string>()
    return jsonFiles(join(root, folder)).flatMap(file => {
      const x = read(schema, root, file), where = relative(root, file)
      if (seen.has(x.id)) throw new Error(`${where}: номер ${x.id} уже занят`)
      seen.add(x.id)
      const usedBooks = parts(x).flatMap(p => p.sources).flatMap(s => (s.kind === 'book' ? [s.bookId] : []))
      for (const b of usedBooks) if (!books.has(b)) throw new Error(`${where}: нет книги «${b}» в books.json`)
      const used = assetIds(x)
      for (const a of used) if (!assetById.has(a)) throw new Error(`${where}: нет рисунка или звука «${a}» в assets.json`)
      const text = isApproved(x, [...books.values()]) && usedBooks.every(b => books.get(b)!.status === 'approved')
      // отметка на экране относится и к рисункам: имя имама стоит только над тем, что он видел целиком
      const approved = text && used.every(a => assetById.get(a)!.approved)
      entries.push({id: x.id, file: where, approved: text})
      if (mode === 'public' && !approved) { skipped.push(x.id); return [] }
      return [{...x, approved}]
    })
  }

  const lessons = take(Lesson, 'lessons', l => [...l.cards, ...l.questions], l => l.cards.flatMap(c => c.assetId ?? []))
    .sort((a, b) => byStage(a, b) || a.order - b.order)
  const tests = take(StageTest, 'tests', t => t.questions, () => []).sort(byStage)
  const guides = take(PrayerGuide, 'prayers', g => g.steps, g => [...new Set(g.steps.flatMap(s => [`pose-${s.pose}-male`, `pose-${s.pose}-female`, ...(s.audioId ? [s.audioId] : [])]))])
    .sort((a, b) => PRAYERS.indexOf(a.id) - PRAYERS.indexOf(b.id))
  const shown = mode === 'public' ? assets.filter(a => a.approved) : assets
  return {lessons, tests, guides, assets: shown, art: Object.fromEntries(Object.entries(art).filter(([id]) => shown.some(a => a.id === id))), books: [...books.values()], entries, skipped}
}
export type Content = ReturnType<typeof loadContent>
export {contentHash}
