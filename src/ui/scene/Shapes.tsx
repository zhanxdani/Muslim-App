'use client' // чтобы рисунки не повторялись ещё раз в данных каждой страницы
/* Набор рисунков пейзажа: один на страницу. Объём даёт белый и тёмный слой поверх цвета, поэтому он подходит к любому небу. */
import {arch, forest, onion, peak} from './shape'

/** Цвет и поверх него свет слева, тень справа. */
const Solid = ({color, d}: {color: string; d: string}) => <><path fill={`var(--${color})`} d={d} /><path fill="url(#p-round)" d={d} /></>

function MosqueShape() {
  return (
    <g id="p-mosque">
      <ellipse cy="-34" rx="190" ry="96" fill="url(#p-glow)" style={{opacity: 'var(--lit)'}} /><ellipse cy="2" rx="150" ry="9" fill="var(--h3)" opacity=".34" />
      {[-126, 126].map(x => (
        <g key={x} transform={`translate(${x} 0)`}>
          <Solid color="wall" d="M-9.5 0-8-146H8L9.5 0z" /><path fill="var(--tile)" opacity=".85" d="M-9-50q9 3 18 0v6q-9 3-18 0zM-8.5-98q8.5 3 17 0v6q-8.5 3-17 0z" />
          <Solid color="wall" d="M-8-140c-2-5-6-5-6-11h28c0 6-4 6-6 11z" /><path fill="var(--wall)" d="M-6-151v-17H6v17z" />
          <path fill="var(--glow)" d={arch(0, -152, 3, 8)} /><Solid color="dome" d={onion(0, -167, 9, 31)} />
          <path stroke="var(--gold)" strokeWidth="2.4" strokeLinecap="round" d="M0-197v-9" /><circle cy="-201" r="2" fill="var(--gold)" />
        </g>
      ))}
      <Solid color="wall" d="M-106 0v-62q0-4 4-4h204q4 0 4 4V0z" /><path fill="var(--tile)" opacity=".85" d="M-106-60h212v4h-212z" />
      {[-67, 67].map(x => <g key={x}><Solid color="wall" d={`M${x - 24}-64v-6q24-5 48 0v6z`} /><Solid color="dome" d={onion(x, -69, 26, 42)} /><path stroke="var(--gold)" strokeWidth="2.6" strokeLinecap="round" d={`M${x}-110v-10`} /></g>)}
      <Solid color="wall" d="M-47-64v-25q47-9 94 0v25z" /><path fill="var(--tile)" opacity=".85" d="M-47-85q47-9 94 0v4.5q-47-9-94 0z" />
      {[-34, -17, 0, 17, 34].map(x => <path key={x} fill="var(--glow)" d={arch(x, -66, 3.4, 6)} />)}
      <Solid color="dome" d={onion(0, -91, 52, 88)} />
      <path fill="none" stroke="var(--dome-l)" strokeWidth="1.6" opacity=".4" d="M-20-92c-13-36-5-56 12-70M20-92c13-36 5-56-12-70M0-91v-74" /><path fill="#fff" opacity=".2" d="M-40-106c-6-20 4-32 20-41-10 13-14 25-13 43z" />
      <path stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" d="M0-178v-10" /><path fill="var(--gold)" d="M4-206a10 10 0 1 0 5 15 8 8 0 1 1-5-15z" />
      <Solid color="wall" d="M-35 0v-76q0-4 4-4h62q4 0 4 4V0z" /><Solid color="tile" d={arch(0, 0, 27, 36)} />
      <path fill="none" stroke="var(--gold)" strokeWidth="1.4" opacity=".75" d={arch(0, 0, 22.5, 34)} /><path fill="var(--glow)" d={arch(0, 0, 16, 30)} />
      {[-88, -64, 64, 88].map(x => <g key={x}><path fill="var(--wall-d)" opacity=".7" d={arch(x, -14, 10, 24)} /><path fill="var(--glow)" d={arch(x, -16, 7, 21)} /></g>)}
      <path fill="var(--wall-d)" d="M-44 0q0-5 5-5h78q5 0 5 5z" />
    </g>
  )
}
const Small = () => (
  <>
    <g id="p-spruce">
      <ellipse cx="4" rx="23" ry="4" fill="var(--spruce-d)" opacity=".28" /><path fill="var(--trunk)" d="M-3 0v-12h6V0z" />
      <path fill="var(--spruce)" d="M0-96c3 11 8 22 15 31 3 4-1 6-6 4 4 10 9 18 15 25 3 4-1 6-7 4 4 9 9 16 14 21 3 4-1 7-6 6-16-4-34-4-50 0-5 1-9-2-6-6 5-5 10-12 14-21-6 2-10 0-7-4 6-7 11-15 15-25-5 2-9 0-6-4 7-9 12-20 15-31z" />
      <path fill="var(--spruce-d)" opacity=".8" d="M0-96c3 11 8 22 15 31 3 4-1 6-6 4 4 10 9 18 15 25 3 4-1 6-7 4 4 9 9 16 14 21 3 4-1 7-6 6-7-2-14-3-21-3 8-14 6-24-1-32 7-8 7-18 0-27 3-10 2-20-3-29z" />
      <path fill="none" stroke="var(--h1)" strokeWidth="2" strokeLinecap="round" opacity=".3" d="M-4-78c-2 6-5 11-8 15M-8-52c-3 7-6 12-10 16M-12-26c-3 5-6 9-9 12" />
    </g>
    <g id="p-yurt">
      <ellipse cx="3" cy="1" rx="58" ry="6" fill="var(--h3)" opacity=".34" /><Solid color="wall" d="M-46 0v-33h92V0q-46 5-92 0z" /><Solid color="wall" d="M-53-31C-47-54-26-68-10-70q10-2 20 0c16 2 37 16 43 39q-53 8-106 0z" />
      <path fill="var(--wool)" d="M-50-34q50 8 100 0l1.5 7q-51.5 8-103 0z" /><path stroke="var(--gold)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray=".1 6" fill="none" d="M-47-30.5q47 7.5 94 0" />
      <path fill="none" stroke="var(--wool)" strokeWidth="1.6" opacity=".55" d="M-7-70c-13 7-23 20-27 36M7-70c13 7 23 20 27 36M0-71v37" /><path fill="var(--trunk)" d="M-11-70q11-5 22 0v4q-11-4-22 0z" />
      <path fill="var(--wool)" d="M-11 2v-25q0-4 4-4H7q4 0 4 4V2z" /><path fill="var(--glow)" d="M-7 2v-21q0-3 3-3h8q3 0 3 3V2z" />
    </g>
    <g id="p-tulips">
      <g fill="none" stroke="var(--stem)" strokeWidth="3" strokeLinecap="round"><path d="M-14 0c1-15-2-26-7-36M2 0c0-18 0-32 1-46M17 0c0-13 3-22 7-31" /><path strokeWidth="5" d="M-12-4c-7-4-13-11-15-20M4-4c7-6 11-13 12-22" /></g>
      {[[-21, -40, -10], [3, -52, 2], [24, -35, 12]].map(([a, b, turn]) => <g key={a} transform={`translate(${a} ${b}) rotate(${turn})`}><path fill="var(--tulip)" d="M0 6c-9 0-13-8-10-21 4 1 7 3 10 7 3-4 6-6 10-7 3 13-1 21-10 21z" /><path fill="#fff" opacity=".2" d="M-7 1c-3-4-3-9-2-14 3 1 5 3 6 5-3 3-4 6-4 9z" /></g>)}
    </g>
    <path id="p-cloud" d="M24 66C6 66 2 51 14 44 7 28 28 17 41 26c6-19 38-23 50-4 14-10 35-2 35 14 18-4 29 9 22 19 11 2 9 11-3 11z" />
  </>
)
/* Горы: вершина x и top, ширина склонов. Главные стоят так, чтобы на телефоне было видно две. */
const RANGES = {
  far: {base: 560, snow: .74, list: [[70, 292, 300, 260], [372, 252, 300, 260], [700, 300, 240, 240], [1010, 262, 260, 260], [1310, 256, 300, 260]]},
  near: {base: 590, snow: .7, list: [[196, 332, 300, 260], [530, 246, 280, 300], [1130, 318, 260, 250], [1420, 330, 260, 200], [862, 214, 310, 330]]},
  low: {base: 238, snow: .7, list: [[140, 84, 230, 220], [560, 88, 220, 210], [330, 34, 260, 250], [1310, 74, 250, 220], [1050, 24, 270, 280], [800, 56, 230, 220]]},
  brook: {base: 330, snow: .68, list: [[80, 122, 200, 180], [570, 92, 230, 220], [306, 38, 260, 250]]},
} as const
function Ranges() {
  return Object.entries(RANGES).map(([id, {base, snow, list}]) => {
    const all = list.map(([x, top, left, right], i) => peak({x, top, left, right, base, snow, seed: i + 3}))
    return [
      ...all.map((p, i) => <clipPath key={i} id={`p-${id}${i}`}><path d={p.body} /></clipPath>),
      <g key={id} id={`p-${id}`}>{all.map((p, i) => <g key={i}><path d={p.body} /><g clipPath={`url(#p-${id}${i})`}><path fill="var(--snow)" opacity=".95" d={p.snow} /><path fill="var(--m2-d)" opacity=".3" d={p.shade} /></g></g>)}</g>,
    ]
  })
}
const WOODS = {'wood-far': {from: -20, to: 1460, y: 506, tall: 38, seed: 5, bend: 9}, wood: {from: -20, to: 1460, y: 523, tall: 50, seed: 11, bend: 6}, 'wood-low': {from: -20, to: 1460, y: 199, tall: 22, seed: 4, bend: 4}, 'wood-brook': {from: -10, to: 730, y: 282, tall: 42, seed: 8, bend: 6}}

export function Shapes() {
  return (
    <svg className="shapes" width="0" height="0" aria-hidden="true">
      <defs>
        <linearGradient id="p-round"><stop offset="0" stopColor="#fff" stopOpacity=".06" /><stop offset=".3" stopColor="#fff" stopOpacity=".34" /><stop offset=".56" stopColor="#fff" stopOpacity="0" /><stop offset=".6" stopColor="#0b2340" stopOpacity="0" /><stop offset="1" stopColor="#0b2340" stopOpacity=".26" /></linearGradient>
        <radialGradient id="p-glow"><stop offset="0" stopColor="#ffd673" stopOpacity=".6" /><stop offset="1" stopColor="#ffd673" stopOpacity="0" /></radialGradient>
        <MosqueShape /><Small /><Ranges />{Object.entries(WOODS).map(([id, w]) => <path key={id} id={`p-${id}`} d={forest(w)} />)}
      </defs>
    </svg>
  )
}
