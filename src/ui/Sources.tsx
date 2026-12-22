import type {Book, Source} from '@/content/schema'
import {t} from '@/i18n/ru'

export function sourceText(s: Source, books: Book[]): string {
  if (s.kind === 'quran') return `${t.sources.quran}, ${s.sura}:${s.aya}`
  if (s.kind === 'hadith') return `${s.collection}, ${t.sources.number} ${s.number}`
  const book = books.find(b => b.id === s.bookId)!
  return `${book.title}, ${t.sources.page} ${s.page}`
}
export function Sources({items, books}: {items: Source[]; books: Book[]}) {
  const lines = new Map(items.map(s => [sourceText(s, books), s.kind === 'book' ? books.find(b => b.id === s.bookId)!.url : undefined]))
  return (
    <section className="small">
      <h3>{t.sources.title}</h3>
      <ul aria-label={t.sources.title}>{[...lines].map(([l, url]) => <li key={l}>{url ? <a href={url}>{l}</a> : l}</li>)}</ul>
    </section>
  )
}
