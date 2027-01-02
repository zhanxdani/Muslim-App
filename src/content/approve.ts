import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {loadContent, type Marked} from './load'
import {loadQuran, quranDir} from './quran'
import {contentHash} from './review'
import {articleSources, Review, type Answer, type Article, type Dua, type Learn, type Lesson, type PrayerGuide, type Source, type StageTest, type Words, type Zakat, wordsBasis, zakatParts} from './schema'

/** Ставит отметку имама. Запускает только человек, после ответа имама. Возвращает изменённый файл. */
export function approve(root: string, id: string, by: string, date: string): string {
  // у перевода своя отметка: «ky:intro-01»
  const [lang, own] = /^ky:/.test(id) ? ['ky' as const, id.slice(3)] : ['ru' as const, id]
  const {entries, assets, lessons, tests, guides, articles, answers, duas, zakat, learn, words, hashes, books} = loadContent('preview', root, lang)
  const save = (file: string, data: unknown) => writeFileSync(join(root, file), JSON.stringify(data, null, 2) + '\n')
  const mark = (hash: string) => Review.parse({by, date, hash})

  // Коран принимается целиком: перевод, сноски и названия сур
  // у кыргызского перевода (koran-ky) своя отметка
  if (id === 'koran' || id === 'koran-ky') {
    const lang = id === 'koran' ? 'ru' : 'ky', file = `${quranDir(lang)}/suras.json`
    save(file, {...JSON.parse(readFileSync(join(root, file), 'utf8')) as object, review: mark(loadQuran('preview', root, lang)!.hash)})
    return file
  }
  const asset = assets.find(a => a.id === id)
  if (asset) {
    const review = mark(createHash('sha256').update(readFileSync(join(root, asset.file))).digest('hex'))
    const all = JSON.parse(readFileSync(join(root, 'assets.json'), 'utf8')) as {id: string}[]
    save('assets.json', all.map(a => (a.id === id ? {...a, review} : a)))
    return 'assets.json'
  }
  const entry = entries.find(e => e.id === own)
  if (!entry) throw new Error(`Нет текста или рисунка с номером «${id}»`)
  const waiting = new Set(books.filter(b => b.status === 'awaiting').map(b => b.id))
  const items: Marked<Lesson | StageTest | PrayerGuide | Article | Answer | Dua | Zakat | Learn | Words>[] = [...lessons, ...tests, ...guides, ...articles, ...answers, ...duas, ...(zakat ? [zakat] : []), ...(learn ? [learn] : []), ...(words ? [words] : [])]
  const item = items.find(x => x.id === own)!
  const parts: {sources: Source[]}[] = 'proof' in item ? [{sources: articleSources(item)}] : 'nisab' in item ? zakatParts(item) : 'items' in item ? [] : 'tips' in item ? item.tips : 'steps' in item ? item.steps : 'cards' in item ? [...item.cards, ...item.questions] : 'questions' in item ? item.questions : [item]
  if (parts.some(p => p.sources.some(s => s.kind === 'book' && waiting.has(s.bookId)))) throw new Error(`«${id}»: сначала укажите книгу, которую назвал имам`)
  const data = JSON.parse(readFileSync(join(root, entry.file), 'utf8')) as object
  // отпечаток берём с того, что прочитала программа: в файле могут быть лишние пробелы
  const {approved: _, ...read} = item
  save(entry.file, {...data, review: mark(contentHash(read, books, ('proof' in item ? item.lessons : 'items' in item ? wordsBasis(item) : []).map(l => hashes.get(l)!)))})
  return entry.file
}
