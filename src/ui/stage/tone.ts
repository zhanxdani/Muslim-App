/** Цвет в том виде, в каком его отдаёт браузер, в три доли от 0 до 1. Прозрачность не нужна. */
export function parse(css: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{6})$/i.exec(css.trim())
  if (hex) return [0, 2, 4].map(i => parseInt(hex[1]!.slice(i, i + 2), 16) / 255) as [number, number, number]
  const m = /^(rgba?|color)\(\s*(srgb\s+)?([^)]+)\)$/i.exec(css.trim())
  if (!m || (m[1]!.toLowerCase() === 'color') !== !!m[2]) return null
  const n = m[3]!.split('/')[0]!.split(/[\s,]+/).filter(Boolean).slice(0, 3).map(Number)
  if (n.length !== 3 || n.some(x => !Number.isFinite(x))) return null
  return (m[2] ? n : n.map(x => x / 255)) as [number, number, number]
}
