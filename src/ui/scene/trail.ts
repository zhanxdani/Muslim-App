export type Stop = {x: number; y: number; side: 'left' | 'right'}
type Way = {points: Stop[]; d: string; rows: number}
const r = (n: number) => Math.round(n * 100) / 100
const COLS = 4

/** Дорога уроков. x в процентах ширины, y в рядах: высоту ряда задаёт вид. */
export function trail(n: number): {narrow: Way; wide: Way} {
  // телефон: плавные повороты сверху вниз
  const a = Array.from({length: n}, (_, i): Stop => { const x = r(50 + 31 * Math.cos((i * Math.PI) / 3)); return {x, y: i + 0.5, side: x > 50 ? 'left' : 'right'} })
  const down = a.map((p, i) => { const q = a[i - 1]; return q ? `C${q.x} ${r(q.y + 0.55)} ${p.x} ${r(p.y - 0.55)} ${p.x} ${p.y}` : `M125 ${r(p.y - 0.3)}C108 ${r(p.y - 0.3)} ${p.x} ${r(p.y - 0.4)} ${p.x} ${p.y}` }).join('')
  // широкий экран: ряды по четыре, туда и обратно
  const b = Array.from({length: n}, (_, i): Stop => {
    const row = Math.floor(i / COLS), k = i % COLS, alone = n % COLS === 1 && n > 1 && i === n - 1
    return {x: alone ? 50 : row % 2 ? 87.5 - k * 25 : 12.5 + k * 25, y: r(row + 0.34 + (k % 2 ? -0.07 : 0.07)), side: 'right'}
  })
  const along = b.map((p, i) => {
    const q = b[i - 1]
    if (!q) return `M-60 ${r(p.y - 0.15)}C-30 ${r(p.y - 0.15)} -5 ${p.y} ${p.x} ${p.y}`
    const row = Math.floor(i / COLS), turn = row !== Math.floor((i - 1) / COLS), out = turn ? (row % 2 ? 17 : -17) : (p.x - q.x) / 2
    return `C${r(q.x + out)} ${q.y} ${r(p.x + (turn ? out + q.x - p.x : -out))} ${p.y} ${p.x} ${p.y}`
  }).join('')
  return {narrow: {points: a, d: down, rows: n}, wide: {points: b, d: along, rows: Math.ceil(n / COLS)}}
}
