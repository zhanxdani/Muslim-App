import type {Book, Source} from '@/content/schema'
import {t} from '@/i18n/ru'

export function sourceText(s: Source, books: Book[]): string {
  if (s.kind === 'quran') return `${t.sources.quran}, ${s.sura}:${s.aya}`
  if (s.kind === 'hadith') return `${s.collection}, ${t.sources.number} ${s.number}`
  const book = books.find(b => b.id === s.bookId)!
  return book.status === 'awaiting' ? book.title : `${book.title}, ${t.sources.page} ${s.page}`
}
export function Sources({items, books}: {items: Source[]; books: Book[]}) {
  const lines = [...new Set(items.map(s => sourceText(s, books)))]
  return (
    <section className="small">
      <h3>{t.sources.title}</h3>
      <ul aria-label={t.sources.title}>{lines.map(l => <li key={l}>{l}</li>)}</ul>
    </section>
  )
}
