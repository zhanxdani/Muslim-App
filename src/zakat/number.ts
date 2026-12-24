const GAP = '\u00a0', DIGITS = 12
export type Pasted = 'sum' | 'weight'
const split = (whole: string) => whole.replace(/\B(?=(\d{3})+$)/g, GAP)
/** 1234567,5 → «1 234 567,5». */
export function format(n: number): string {
  const [whole = '0', part] = String(Math.round(n * 100) / 100).split('.')
  return split(whole) + (part ? `,${part}` : '')
}
export const parse = (text: string) => Number(text.replace(/[^\d.,]/g, '').replace(',', '.')) || 0

/** Вставленное число читаем так, как его прочтёт человек: 1,234,567.89 и 1.234.567,89 значат одно и то же. Одиночный знак перед тремя цифрами в сумме делит тысячи, а в граммах отделяет доли. */
function unpaste(text: string, at: number, parts: 0 | 2, kind: Pasted): {text: string; at: number} {
  const marks = [...text.matchAll(/[.,]/g)], last = marks.at(-1)?.index ?? text.length, digits = (s: string) => s.replace(/\D/g, '')
  const whole = digits(text.slice(0, last)), tail = digits(text.slice(last)), mixed = new Set(marks.map(m => m[0])).size > 1
  const point = tail && (mixed || tail.length !== 3 || (marks.length === 1 && (kind === 'weight' || whole.length > 3 || /^0?$/.test(whole)))) ? last : -1
  const kept = text.split('').map((c, i) => (i === point ? ',' : /\d/.test(c) && (parts || point < 0 || i < point) ? c : ''))
  return {text: kept.join(''), at: kept.slice(0, at).join('').length}
}
/** Приводит набранное к числу с пробелами между тысячами. at: где каретка, она остаётся после той же цифры. parts: сколько цифр после запятой, digits: сколько до неё. pasted: текст не набран по одной цифре, а вставлен. */
export function retype(text: string, at: number, parts: 0 | 2, digits = DIGITS, pasted?: Pasted): {text: string; at: number} {
  if (pasted) ({text, at} = unpaste(text, at, parts, pasted))
  let clean = '', before = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!, comma = clean.indexOf(',')
    const next = /\d/.test(c) ? c : parts && /[.,]/.test(c) && comma < 0 ? ',' : ''
    const full = comma < 0 ? next !== ',' && clean.length >= digits : clean.length - comma > parts
    if (!next || full) continue
    clean += next
    if (i < at) before++
  }
  const zeros = clean.match(/^0+(?=\d)/)?.[0].length ?? 0
  clean = clean.slice(zeros); before = Math.max(0, before - zeros)
  const [whole = '', part] = clean.split(','), shown = split(whole) + (part === undefined ? '' : `,${part}`)
  let place = 0
  while (before > 0) { if (shown[place] !== GAP) before--; place++ }
  return {text: shown, at: place}
}
