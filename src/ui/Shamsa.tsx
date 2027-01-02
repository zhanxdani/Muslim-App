import {useId, type CSSProperties} from 'react'

/** Сколько лепестков приходится на один аят: у короткой суры медальон тоже должен быть полным. */
const per = (of: number) => Math.max(1, Math.round(12 / of))
/**
 * Шамса: золотой медальон, которым в рукописях открывают Коран. Каждый выученный аят золотит свои лепестки.
 * now: аят, который учат сейчас. text: что стоит в середине.
 */
export function Shamsa({of, n, now, text}: {of: number; n: number; now?: number; text?: string}) {
  const id = useId(), each = per(of), all = of * each, half = Math.PI / all
  // ширина лепестка от числа лепестков: соседние почти касаются
  const w = Math.min(21, Math.tan(half) * 66 * 0.94), full = n >= of
  return (
    <svg className="shamsa" viewBox="-110 -110 220 220" data-full={full || undefined} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="0" y1="-92" x2="0" y2="-36"><stop offset="0" stopColor="var(--gilt-lit)" /><stop offset="1" stopColor="var(--gilt)" /></linearGradient>
        <radialGradient id={`${id}c`}><stop offset="0" stopColor="var(--lapis)" /><stop offset="1" stopColor="var(--lapis-d)" /></radialGradient>
      </defs>
      <g className="rays">{Array.from({length: all * 2}, (_, i) => <path key={i} d={i % 2 ? 'M0-95v-7' : 'M0-98v-10'} transform={`rotate(${((i + .5) * 180) / all})`} />)}</g>
      <circle className="hoop" r="93.500" />
      {Array.from({length: all}, (_, i) => {
        const a = Math.floor(i / each) + 1, state = a <= n ? 'on' : a === now ? 'now' : undefined
        return (
          <g key={i} className="petal" data-state={state} transform={`rotate(${((i + .5) * 360) / all - 180 / of})`} style={{'--i': i % each} as CSSProperties}>
            <path className="leaf-empty" d={`M0-40C${w}-50 ${w}-70 0-90C${-w}-70 ${-w}-50 0-40z`} />
            <g className="leaf-gold"><path fill={`url(#${id}g)`} d={`M0-40C${w}-50 ${w}-70 0-90C${-w}-70 ${-w}-50 0-40z`} /><path className="vein" d={`M0-50C${w * .42}-56 ${w * .42}-66 0-76C${-w * .42}-66 ${-w * .42}-56 0-50z`} /></g>
            <circle className="berry" r="2.600" cy="-86" transform={`rotate(${180 / all})`} />
          </g>
        )
      })}
      <circle className="core" r="37" fill={`url(#${id}c)`} /><circle className="ring" r="37" /><circle className="ring thin" r="32" />
      {text ? <text className="core-text" y="1" data-long={text.length > 2 || undefined}>{text}</text> : full ? <path className="tick" d="M-13 1l9 9 17-19" /> : <path className="star" d={STAR} />}
    </svg>
  )
}
/** Восьмиконечная звезда: два повёрнутых квадрата. */
const STAR = 'M0-17L5-12H12V-5L17 0L12 5V12H5L0 17L-5 12H-12V5L-17 0L-12-5V-12H-5z'
