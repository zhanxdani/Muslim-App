import type {Book, Source} from '@/content/schema'
import {t} from '@/i18n/ru'
import {SuraLink} from './SuraLink'

export function sourceText(s: Source, books: Book[]): string {
  if (s.kind === 'quran') return `${t.sources.quran}, ${s.sura}:${s.aya}`
  if (s.kind === 'hadith') return `${s.collection}, ${t.sources.number} ${s.number}`
  if (s.kind === 'fatwa') return `${t.sources.fatwa[/^https:\/\/(www\.)?muftiyat\.kg\//.test(s.url) ? 'kg' : 'kz']}: «${s.title}»`
  const book = books.find(b => b.id === s.bookId)!
  return `${book.title}, ${t.sources.page} ${s.page}`
}
/** Место в Коране открывается в разделе «Коран». from: куда вернёт крестик, пусто: к списку сур, undefined: раздел ещё закрыт. */
export function QuranLink({sura, aya, from}: {sura: number; aya: string; from?: string}) {
  const text = sourceText({kind: 'quran', sura, aya}, [])
  return from === undefined ? text : <SuraLink s={sura} a={parseInt(aya)} from={from}>{text}</SuraLink>
}
const span = (aya: string) => { const [from = 0, to = from] = aya.split('-').map(Number); return [from, to] as const }
/** Сначала Коран, потом хадисы, потом книги, потом ответы муфтията. Страницы одной книги и номера одного сборника собираются в одну строку: «с. 51, 54». Аят внутри уже названного отрывка не повторяется. */
function gather(items: Source[]): Source[] {
  const ayas = items.flatMap(s => (s.kind === 'quran' ? [s] : [])).sort((a, b) => a.sura - b.sura || span(a.aya)[0] - span(b.aya)[0] || span(b.aya)[1] - span(a.aya)[1])
  const quran = ayas.filter((s, i) => !ayas.slice(0, i).some(x => x.sura === s.sura && span(x.aya)[1] >= span(s.aya)[1]))
  const rows = new Map<string, {s: Source; at: Set<string>}>()
  for (const kind of ['hadith', 'book']) for (const s of items) {
    if (s.kind !== kind || s.kind === 'quran' || s.kind === 'fatwa') continue
    const [key, at] = s.kind === 'book' ? [s.bookId, s.page] : [s.collection, s.number], row = rows.get(key) ?? {s, at: new Set()}
    rows.set(key, {s, at: row.at.add(at)})
  }
  const sorted = (at: Set<string>) => [...at].sort((a, b) => Number(a.includes('/')) - Number(b.includes('/')) || a.localeCompare(b, 'ru', {numeric: true})).join(', ')
  const fatwas = items.flatMap(s => (s.kind === 'fatwa' ? [s] : [])).filter((s, i, all) => all.findIndex(x => x.url === s.url) === i)
  return [...quran, ...[...rows.values()].map(({s, at}) => (s.kind === 'book' ? {...s, page: sorted(at)} : {...s, number: sorted(at)} as Source)), ...fatwas]
}
export function Sources({items, books, from}: {items: Source[]; books: Book[]; from?: string}) {
  const line = (s: Source) => {
    if (s.kind === 'quran') return <QuranLink {...s} from={from} />
    const text = sourceText(s, books), url = s.kind === 'fatwa' ? s.url : s.kind === 'book' && books.find(b => b.id === s.bookId)!.url
    return url ? <a href={url}>{text}</a> : text
  }
  return (
    <section className="small">
      <h3>{t.sources.title}</h3>
      <ul aria-label={t.sources.title}>{gather(items).map(s => <li key={sourceText(s, books)}>{line(s)}</li>)}</ul>
    </section>
  )
}
