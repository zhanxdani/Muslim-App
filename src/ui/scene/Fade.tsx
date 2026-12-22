type Tone = readonly [at: number, color: string, opacity?: number]
/** Плавный переход цвета сверху вниз (или слева направо). */
export function Fade({id, tones, across}: {id: string; tones: readonly Tone[]; across?: boolean}) {
  return <linearGradient id={id} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>{tones.map(([at, stopColor, stopOpacity]) => <stop key={at} offset={at} style={{stopColor, stopOpacity}} />)}</linearGradient>
}
export const mix = (a: string, b: string, part: number) => `color-mix(in oklab,var(--${a}),var(--${b}) ${part}%)`

