import type {CSSProperties, ReactNode} from 'react'
import {Mosque, Spruce, Tulips, Yurt} from './Land'
import {trail} from './trail'

type Put = {x: number; y: number; k: number}
/** Дом с голубыми ставнями: широкая сторона 96, стоит на нуле. */
function House({x, y, k, roof}: Put & {roof: string}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path fill="var(--wall-2)" d="M20-80h11v24H20z" /><path fill={roof} d="M18-83h15v5H18z" />
      <path fill="var(--wall)" d="M-40 0v-46h80V0z" /><path fill="var(--wall-2)" d="M10 0v-46h30V0z" opacity=".55" /><path fill="#0b2340" opacity=".13" d="M-40-46h80v6h-80z" />
      <path fill={roof} stroke={roof} strokeWidth="4" strokeLinejoin="round" d="M-46-46l20-26h52l20 26z" /><path fill="#fff" opacity=".22" d="M-44-47l19-24h16l-12 24z" /><path fill="#0b2340" opacity=".16" d="M14-47l8-24h4l18 24z" />
      <path fill="var(--shutter)" d="M-33-31h22v17h-22zM11-31h22v17H11z" /><path fill="var(--lamp)" d="M-28-32h12v19h-12zM16-32h12v19H16z" /><path fill="none" stroke="var(--wall)" strokeWidth="2" d="M-22-32v19M-28-23h12M22-32v19M16-23h12" />
      <path fill="var(--shutter)" d="M-7 0v-23c0-4 3-7 7-7s7 3 7 7V0z" /><path fill="#fff" opacity=".3" d="M-4-2v-20c0-2 1-4 3-4v24z" />
    </g>
  )
}
/** Яблоня. */
const Apple = ({x, y, k}: Put) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path fill="none" stroke="var(--trunk)" strokeWidth="7" strokeLinecap="round" d="M0-2c1-14 0-24 0-34M0-28c-5-6-10-9-14-14M1-30c5-6 9-8 13-14" />
    <path fill="var(--crown)" d="M-30-34c-12-4-14-20-4-26-2-14 12-22 22-17 8-10 26-8 30 3 14-1 21 13 14 23 6 11-4 21-14 18-9 8-22 8-29 1-7 4-15 3-19-2z" /><path fill="#fff" opacity=".2" d="M-28-46c-6-10 2-18 9-17 1-10 13-14 21-9-10 2-14 8-15 16-9 0-13 4-15 10z" /><path fill="#0b2340" opacity=".14" d="M-10-32c18 4 34-2 40-22 8 10 0 23-12 21-9 7-20 8-28 1z" />
    {[[-24, -46], [-8, -62], [12, -52], [-4, -40], [24, -44], [16, -70]].map(([a, b]) => <g key={a}><circle cx={a} cy={b} r="4.6" fill="var(--fruit)" /><circle cx={a! - 1.4} cy={b! - 1.6} r="1.3" fill="#fff" opacity=".7" /></g>)}
  </g>
)
/** Тополь. */
const Poplar = ({x, y, k}: Put) => <g transform={`translate(${x} ${y}) scale(${k})`}><path fill="var(--trunk)" d="M-3 0v-22h6V0z" /><path fill="var(--crown)" d="M0-118c13 20 17 46 14 72-2 18-8 26-14 26s-12-8-14-26c-3-26 1-52 14-72z" /><path fill="#0b2340" opacity=".14" d="M3-112c11 22 14 44 11 66-2 18-8 26-14 26 8-20 9-60 3-92z" /></g>

/** Мелочи по сторонам дороги. */
const THINGS: Record<string, ReactNode> = {
  spruce: <><Spruce x={38} y={92} k={.95} /><Spruce x={66} y={96} k={.62} /></>,
  yurt: <Yurt x={50} y={88} k={.86} />,
  tulips: <Tulips x={50} y={94} k={1.12} />,
  // ковыль: перья травы, которые ветер клонит в одну сторону
  kovyl: <g fill="none" strokeLinecap="round"><path stroke="var(--stem)" strokeWidth="3" d="M46 94c0-20 2-34 8-48M52 94c2-24 10-38 20-46M40 94c-3-16-3-30 0-44M58 94c5-14 14-22 24-26M34 94c-6-10-10-20-11-30" /><path stroke="var(--plume)" strokeWidth="7" d="M54 46c4-14 12-24 26-28M72 48c8-8 16-11 25-10M40 50c1-16 7-28 18-36M82 68c6-3 11-4 16-3M23 64c-1-14 3-25 12-33" /><path stroke="#fff" strokeWidth="2" opacity=".7" d="M57 40c4-9 10-16 20-19M42 44c1-12 6-22 14-28M25 58c0-11 3-19 9-25" /></g>,
  peak: <><path fill="var(--m2)" d="M-14 92C2 78 10 58 26 46c10-10 14-26 24-32 12 8 14 24 26 34 14 12 22 32 38 44z" /><path fill="var(--snow)" d="M50 14c-10 6-14 22-24 32 6 4 8-3 14 2 5 5 9-6 15-1 6 4 10-4 16-2-8-10-11-24-21-31z" /><path fill="var(--m2-d)" opacity=".36" d="M50 14c12 8 14 24 26 34 14 12 22 32 38 44H62c6-18-10-28-6-46 1-12-6-20-6-32z" /></>,
  stones: <>{['var(--stone)', 'url(#p-round)'].map(fill => <path key={fill} fill={fill} d="M8 86c-2-14 12-24 30-23 17 1 28 11 26 23-1 9-54 10-56 0zM56 92c-1-9 8-15 19-14 10 0 17 6 16 14-1 6-34 6-35 0z" />)}<path fill="var(--stone-l)" opacity=".75" d="M17 78c4-8 14-11 24-9 8 1 5 6-3 7-9 1-16 7-21 2zM63 87c3-5 9-6 15-5 5 1 3 4-2 4-5 1-10 4-13 1z" /></>,
  reeds: <g fill="none" strokeWidth="3" strokeLinecap="round" stroke="var(--stem)"><path d="M34 94c0-30-4-44-8-58M48 94V22M62 94c0-26 4-38 9-52M40 94c-4-14-12-20-20-24M56 94c4-12 14-18 22-20" /><path stroke="var(--trunk)" strokeWidth="8" d="M26 36l-2-14M48 28V12M71 44l3-14" /></g>,
  lantern: <><circle cx="58" cy="54" r="46" fill="url(#p-glow)" style={{opacity: 'calc(.45 + var(--lit)*.5)'}} /><path stroke="var(--post)" strokeWidth="5" strokeLinecap="round" fill="none" d="M30 94V20c0-8 28-8 28 4v8" /><path fill="var(--gold)" d="M46 32h24l5 10H41z" /><path fill="var(--lamp)" stroke="var(--gold)" strokeWidth="2.5" strokeLinejoin="round" d="M43 42h30l-4 24H47z" /><path fill="var(--gold)" d="M46 66h24v5H46z" /></>,
  house: <House x={50} y={92} k={.92} roof="var(--roof)" />,
  apple: <Apple x={50} y={94} k={.94} />,
}
const ALONG = {path: ['kovyl', 'tulips', 'yurt', 'kovyl'], rocks: ['stones', 'peak', 'lantern', 'spruce'], river: ['reeds', 'stones', 'tulips', 'spruce'], carpet: ['yurt', 'tulips', 'lantern', 'spruce'], street: ['apple', 'apple', 'house', 'lantern']} as const
/** К чему приводит дорога. */
const GATE: Partial<Record<keyof typeof ALONG, ReactNode>> = {
  path: <><Yurt x={-62} y={-2} k={1.1} /><Yurt x={64} y={0} k={.86} /><Yurt x={2} y={2} k={1.5} /><Tulips x={-126} y={4} k={.8} /><Tulips x={124} y={4} k={.9} /></>,
  rocks: <>{([[-78, 1.25], [74, 1.45], [-4, 1.9]] as const).map(([x, k]) => <g key={x} transform={`translate(${x - 50 * k} ${-92 * k}) scale(${k})`}>{THINGS.peak}</g>)}<Spruce x={-112} y={2} k={.72} /><Spruce x={-88} y={4} k={.5} /><Spruce x={116} y={2} k={.8} /></>,
  carpet: <Mosque />,
  street: <><Poplar x={-112} y={0} k={1.06} /><Poplar x={-30} y={-2} k={1.22} /><Poplar x={112} y={0} k={.94} /><House x={-70} y={0} k={.98} roof="var(--roof-2)" /><House x={70} y={0} k={.92} roof="var(--roof)" /><House x={4} y={4} k={1.26} roof="var(--roof)" /><Apple x={-122} y={6} k={.5} /><Apple x={124} y={6} k={.56} /></>,
}

export type Bed = keyof typeof ALONG
/** Что видно издалека: свёрнутая ступень показывает место, к которому ведёт её дорога. У реки это заводь с камышом. */
export const Vista = ({bed}: {bed: Bed}) => (
  <svg className="vista" data-sky="day" viewBox="-150 -206 300 212" aria-hidden="true">
    {GATE[bed] ?? <>
      <path fill="var(--river-bank)" d="M-152 8c6-44 60-62 118-64 70-3 100 10 142 34 22 12 40 20 44 30z" /><path fill="var(--river)" d="M-130 8c10-32 54-48 102-50 62-2 88 10 124 30 16 9 30 13 34 20z" /><path fill="none" stroke="var(--foam-line)" strokeWidth="4" strokeLinecap="round" opacity=".85" d="M-62-18h46M4-26h30M-14-4h64" />
      {([['reeds', -146, -122, 1.1], ['stones', 30, -96, 1.02], ['reeds', 62, -112, .78], ['tulips', -52, -138, .66]] as const).map(([what, x, y, k]) => <g key={`${what}${x}`} transform={`translate(${x} ${y}) scale(${k})`}>{THINGS[what]}</g>)}
    </>}
  </svg>
)
/** Дорога уроков: степная тропа, горная тропа из камней, река, ковровая дорожка и мощёная улица. stops по порядку, goal последняя остановка. */
export function TrailMap({bed, stops, goal}: {bed: Bed; stops: ReactNode[]; goal?: ReactNode}) {
  const n = stops.length + (goal ? 1 : 0), {narrow, wide} = trail(n)
  const place = (i: number) => ({'--x': narrow.points[i]!.x, '--y': narrow.points[i]!.y, '--X': wide.points[i]!.x, '--Y': wide.points[i]!.y}) as CSSProperties
  return (
    <div className="map" data-sky="day" data-bed={bed} style={{'--rows': n, '--Rows': wide.rows} as CSSProperties}>
      {([['narrow', narrow], ['wide', wide]] as const).map(([kind, way]) => (
        <svg key={kind} className={`bed ${kind}`} viewBox={`0 0 100 ${way.rows}`} preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map(k => <path key={k} className={`b${k}`} d={way.d} vectorEffect="non-scaling-stroke" />)}
        </svg>
      ))}
      <div aria-hidden="true">
        {narrow.points.map((p, i) => {
          if (i % 3 === 0 || i === n - 1) return null
          // на телефоне у дальнего края, на широком экране между соседними остановками; на повороте места нет
          const kind = ALONG[bed][i % 4]!, a = wide.points[i - 1]!, b = wide.points[i]!
          return <svg key={i} data-kind={kind} className={a.x === b.x ? 'thing turn' : 'thing'} viewBox="0 0 100 100" style={{'--x': p.x > 50 ? 95 : 5, '--y': p.y, '--X': (a.x + b.x) / 2, '--Y': Math.floor(b.y) + 0.8} as CSSProperties}>{THINGS[kind]}</svg>
        })}
        {goal && GATE[bed] && <svg className="gate" viewBox="-150 -206 300 212" style={place(n - 1)}>{GATE[bed]}</svg>}
      </div>
      <ol>{stops.map((stop, i) => <li key={i} className={`stop ${narrow.points[i]!.side}`} style={place(i)}>{stop}</li>)}</ol>
      {goal && <div className={`stop goal ${narrow.points[n - 1]!.side}`} style={place(n - 1)}>{goal}</div>}
    </div>
  )
}
