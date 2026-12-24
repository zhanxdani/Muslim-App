/** Цитаты из книг нужны имаму, на страницу они не уходят. Убирает их на любой глубине: в уроке, вопросе, шаге намаза. */
export function plain<T>(x: T): T {
  if (Array.isArray(x)) return x.map(plain) as T
  if (x === null || typeof x !== 'object') return x
  return Object.fromEntries(Object.entries(x).filter(([k, v]) => !(k === 'quote' && typeof v === 'string' && 'kind' in x)).map(([k, v]) => [k, plain(v)])) as T
}
