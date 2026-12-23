/** Арабский текст, перевод и сноски переводчика, как в источнике. */
export type Ayah = [arabic: string, translation: string, notes: string]
export type Block = {from: number; to: number; arabic: string[]; translation: string; notes: string}

/** Иногда у нескольких аятов подряд один перевод, он начинается с их номеров: «28, 29, 30.». Такой перевод показываем один раз. */
export function blocks(ayahs: Ayah[]): Block[] {
  const out: Block[] = []
  for (let i = 0; i < ayahs.length;) {
    const [, translation, notes] = ayahs[i]!, list = /^\d+(?:, ?\d+)+(?=\.)/.exec(translation)?.[0].split(',').map(Number) ?? []
    const n = list[0] === i + 1 && list.every((x, k) => x === i + 1 + k) ? Math.min(list.length, ayahs.length - i) : 1
    out.push({from: i + 1, to: i + n, arabic: ayahs.slice(i, i + n).map(a => a[0]), translation, notes})
    i += n
  }
  return out
}
