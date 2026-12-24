import {createHash} from 'node:crypto'
import type {Book, Review} from './schema'

const sorted = (x: unknown): unknown =>
  Array.isArray(x) ? x.map(sorted)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)]))
  : x

const cited = (x: unknown): string[] => {
  if (!x || typeof x !== 'object') return []
  const {kind, bookId} = x as {kind?: string; bookId?: string}
  return [...(kind === 'book' && bookId ? [bookId] : []), ...Object.values(x).flatMap(cited)]
}

/**
 * Отпечаток содержания вместе с названиями книг, на которые оно ссылается: читатель видит их под текстом.
 * Поле review не входит: отметка не должна менять то, что она подтверждает.
 * basis: отпечатки уроков, на основе которых написана статья. Правка урока отправляет статью на перепроверку.
 */
export function contentHash(item: object, books: Pick<Book, 'id' | 'title'>[] = [], basis: string[] = []): string {
  const {review: _, ...rest} = item as {review?: unknown}
  const used = new Set(cited(rest)), titles = books.filter(b => used.has(b.id)).map(({id, title}) => ({id, title})).sort((a, b) => (a.id < b.id ? -1 : 1))
  return createHash('sha256').update(JSON.stringify(sorted(basis.length ? {rest, titles, basis} : titles.length ? {rest, titles} : rest))).digest('hex')
}

/** Отметка действует, пока содержание то же самое. */
export const isApproved = (item: object, books?: Pick<Book, 'id' | 'title'>[], basis?: string[]) =>
  (item as {review?: Review}).review?.hash === contentHash(item, books, basis)
