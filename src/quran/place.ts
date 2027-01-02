/** Место в Коране: «2:255». */
export type Place = {s: number; a: number}
export function parsePlace(text: string | null | undefined): Place | null {
  const m = /^(\d{1,3}):(\d{1,3})$/.exec(text ?? ''), s = Number(m?.[1]), a = Number(m?.[2])
  return m && s >= 1 && s <= 114 && a >= 1 ? {s, a} : null
}
export const placeText = (s: number, a: number) => `${s}:${a}`
export const sortPlaces = (list: string[]) => list.flatMap(x => { const p = parsePlace(x); return p ? [{x, k: p.s * 1000 + p.a}] : [] }).sort((a, b) => a.k - b.k).map(p => p.x)

/** Адрес экрана чтения. from: откуда пришли, чтобы крестик вернул туда же. */
export const readUrl = (s: number, a?: number, from?: string) => `/koran/sura/?s=${s}${a ? `&a=${a}` : ''}${from ? `&iz=${from}` : ''}`
/** Обратный адрес бывает только уроком, статьёй, намазом, дуа, рамаданом, киблой, закятом или списком «Учить наизусть» на этом же сайте. */
export function backTo(from: string | null): string | null {
  if (from === 'ramadan' || from === 'kibla' || from === 'zakyat') return `/${from}/`
  if (from === 'koran/naizust') return `/${from}/`
  const m = /^(urok|namaz|enciklopediya|dua)\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/.exec(from ?? '')
  return m ? `/${m[1]}/${m[2]}/${m[3] ? `#${m[3]}` : ''}` : null
}
