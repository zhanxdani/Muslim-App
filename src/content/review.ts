import {createHash} from 'node:crypto'
import type {Review} from './schema'

const sorted = (x: unknown): unknown =>
  Array.isArray(x) ? x.map(sorted)
  : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)]))
  : x

/** Отпечаток содержания. Поле review не входит: отметка не должна менять то, что она подтверждает. */
export function contentHash(item: object): string {
  const {review: _, ...rest} = item as {review?: unknown}
  return createHash('sha256').update(JSON.stringify(sorted(rest))).digest('hex')
}

/** Отметка действует, пока содержание то же самое. */
export const isApproved = (item: {review: Review | unknown}) =>
  (item.review as Review)?.hash === contentHash(item)
