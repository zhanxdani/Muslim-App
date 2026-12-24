'use client'
import {useEffect, useId, useRef, useState, type CSSProperties} from 'react'
import {Fade} from '../scene/Fade'
import {STAR8} from '../Tally'

const COLS = 8, STEP = 30, COINS = 40, at = (i: number) => [15 + (i % COLS) * STEP, 15 + Math.floor(i / COLS) * STEP] as const
const ROOT = {x: 300, y: 152}
/** Семь стеблей из одной точки: наклон в градусах и длина. */
const STALKS = [[-22, 88], [-13, 102], [-5, 110], [4, 116], [13, 110], [23, 100], [34, 86]].map(([lean, long]) => {
  const a = (lean! * Math.PI) / 180, x = Math.sin(a) * long!, y = -Math.cos(a) * long!, mx = x * .22, my = y * .62
  return {d: `M0 0Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`, x, y, turn: (Math.atan2(x - mx, -(y - my)) * 180) / Math.PI}
})
/** Холм во всю ширину экрана: на нём растут колосья. FRONT: его передний склон, монета наполовину под ним. */
const HILL = 'M-1600 262C-900 236-420 214-90 203 60 198 190 168 300 153c170-14 620 40 1300 66v420H-1600z', FRONT = 'M196 240c30-46 62-79 104-79s88 40 122 79z'
const GRAINS = [0, 1, 2, 3, 4]

/** Сорок монет и земля рядом. lit: сколько монет горит. full: сороковая падает в землю, и из неё вырастают колосья. */
export function Coins({lit, full, label}: {lit: number; full: boolean; label: string}) {
  const k = useId(), box = useRef<SVGSVGElement>(null), [seen, setSeen] = useState(true)
  // число вписывают ниже, картинки в это время не видно: колосья растут, когда человек на неё смотрит
  useEffect(() => {
    if (!full) { setSeen(false); return }
    const watch = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setSeen(true); watch.disconnect() } }, {threshold: .5})
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [full])
  const wave = (i: number) => ({'--i': i}) as CSSProperties
  const gold = (i: number) => <use href={`#${k}c`} className="zak-gold" data-lit={i < lit || undefined} style={wave(i)} />
  return (
    <svg ref={box} className="zak-scene" viewBox="0 0 372 186" role="img" aria-label={label} data-full={(full && seen) || undefined}>
      <defs>
        <Fade id={`${k}g`} tones={[[0, '#ffeeb0'], [.45, '#f8c840'], [1, '#e09a1c']]} /><linearGradient id={`${k}s`} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="290"><stop style={{stopColor: 'var(--h2)'}} /><stop offset="1" style={{stopColor: 'var(--h3)'}} /></linearGradient>
        <g id={`${k}c`}><circle r="13" fill={`url(#${k}g)`} stroke="#b87812" strokeWidth="1.300" /><circle r="9.600" fill="none" stroke="#fff6d2" strokeWidth="1.100" opacity=".85" /><path d={STAR8} transform="translate(-5.500 -5.500) scale(.11)" fill="#b87812" /></g>
        <g id={`${k}e`}>
          <path d="M0-30v-15M2-27l6-15M-2-27l-6-15" stroke="#e6b23f" strokeWidth="1.300" strokeLinecap="round" fill="none" />
          {GRAINS.map(n => <path key={n} d={`M0 ${-n * 6}c6-1 9-6 7.500-12-5.500 1-8.500 6-7.500 12zM0 ${-n * 6}c-6-1-9-6-7.500-12 5.500 1 8.500 6 7.500 12z`} fill={n % 2 ? '#f6c74c' : '#eab02f'} stroke="#b87812" strokeWidth=".700" />)}
          <path d="M0-27c4-3 4-8 0-12-4 4-4 9 0 12z" fill="#f6c74c" stroke="#b87812" strokeWidth=".700" />
        </g>
      </defs>
      <path d={HILL} fill={`url(#${k}s)`} />
      {Array.from({length: COINS}, (_, i) => {
        const [x, y] = at(i), last = i === COINS - 1
        return <g key={i} transform={`translate(${x} ${y})`}><circle className="zak-ring" r="12.400" />{last ? <g className="zak-across"><g className="zak-down">{gold(i)}</g></g> : gold(i)}</g>
      })}
      <g transform={`translate(${ROOT.x} ${ROOT.y})`}>
        {STALKS.map((s, i) => (
          <g key={i} style={wave(i)}>
            <path className="zak-stalk" d={s.d} pathLength="1" />
            <g transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.turn.toFixed(1)}) scale(.86)`}><use href={`#${k}e`} className="zak-ear" /></g>
          </g>
        ))}
      </g>
      <path d={FRONT} fill={`url(#${k}s)`} />
    </svg>
  )
}
