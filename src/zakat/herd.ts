/** Сколько овец отдать. rows: с какого числа голов сколько, step: дальше ещё одна за каждые столько голов. */
export function flock(n: number, rows: [number, number][], step: number): number {
  const [from, heads] = rows.findLast(([least]) => n >= least) ?? [0, 0]
  return heads + (from === rows.at(-1)![0] ? Math.floor((n - from) / step) : 0)
}
/** Наборы [годовалых, двухлетних]: за каждые one голов годовалая, за каждые two двухлетняя. Подходят все, что сходятся ровно на последнем полном десятке. */
export function cattle(n: number, one: number, two: number): [number, number][] {
  for (let heads = Math.floor(n / 10) * 10; heads >= one; heads -= 10) {
    const sets: [number, number][] = []
    for (let b = 0; b * two <= heads; b++) if ((heads - b * two) % one === 0) sets.push([(heads - b * two) / one, b])
    if (sets.length) return sets
  }
  return []
}
const small = (s: string) => s[0]!.toLowerCase() + s.slice(1)
/** Наборы словами. До трёх названы все, дальше первый и последний: верен любой. */
export function herdText(sets: [number, number][], names: readonly [string, string]): string {
  const some = sets.length > 3 ? [sets[0]!, sets.at(-1)!] : sets
  const lines = some.map(set => set.flatMap((n, i) => (n ? [names[i]! + (n > 1 ? ` × ${n}` : '')] : [])).map((s, i) => (i ? small(s) : s)).join(' и '))
  return lines.map((s, i) => (i ? small(s) : s)).join(' или ')
}
/** Строка таблицы о верблюдах. После last голов таблица кончается: ask. */
export const camels = (n: number, rows: [number, string][], last: number): string | null => (n > last ? 'ask' : rows.findLast(([least]) => n >= least)?.[1] ?? null)
