import type {Book, Source} from '@/content/schema'
import {t} from '@/i18n/ru'
import {SuraLink} from './SuraLink'

export function sourceText(s: Source, books: Book[]): string {
  if (s.kind === 'quran') return `${t.sources.quran}, ${s.sura}:${s.aya}`
  if (s.kind === 'hadith') return `${s.collection}, ${t.sources.number} ${s.number}`
  const book = books.find(b => b.id === s.bookId)!
  return `${book.title}, ${t.sources.page} ${s.page}`
}
/** Место в Коране открывается в разделе «Коран». from: куда вернёт крестик, пусто: к списку сур, undefined: раздел ещё закрыт. */
export function QuranLink({sura, aya, from}: {sura: number; aya: string; from?: string}) {
  const text = sourceText({kind: 'quran', sura, aya}, [])
  return from === undefined ? text : <SuraLink s={sura} a={parseInt(aya)} from={from}>{text}</SuraLink>
}
export function Sources({items, books, from}: {items: Source[]; books: Book[]; from?: string}) {
  const lines = new Map(items.map(s => [sourceText(s, books), s]))
  const line = (s: Source, text: string) => {
    if (s.kind === 'quran') return <QuranLink {...s} from={from} />
    const url = s.kind === 'book' && books.find(b => b.id === s.bookId)!.url
    return url ? <a href={url}>{text}</a> : text
  }
  return (
    <section className="small">
      <h3>{t.sources.title}</h3>
      <ul aria-label={t.sources.title}>{[...lines].map(([text, s]) => <li key={text}>{line(s, text)}</li>)}</ul>
    </section>
  )
}
