import type {Source} from './schema'

/** Цитаты из книг нужны имаму, на страницу они не уходят. */
export const plain = (sources: Source[]) => sources.map(s => ('quote' in s ? {...s, quote: undefined} : s)) as Source[]
