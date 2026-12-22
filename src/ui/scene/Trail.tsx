import type {CSSProperties, ReactNode} from 'react'
import {Mosque, Spruce, Tulips, Yurt} from './Land'
import {trail} from './trail'

/** Мелочи по сторонам дороги. */
const THINGS: Record<string, ReactNode> = {
  spruce: <><Spruce x={38} y={92} k={.95} /><Spruce x={66} y={96} k={.62} /></>,
  yurt: <Yurt x={50} y={88} k={.86} />,
  tulips: <Tulips x={50} y={94} k={1.12} />,
  stones: <>{['var(--stone)', 'url(#p-round)'].map(fill => <path key={fill} fill={fill} d="M8 86c-2-14 12-24 30-23 17 1 28 11 26 23-1 9-54 10-56 0zM56 92c-1-9 8-15 19-14 10 0 17 6 16 14-1 6-34 6-35 0z" />)}<path fill="var(--stone-l)" opacity=".75" d="M17 78c4-8 14-11 24-9 8 1 5 6-3 7-9 1-16 7-21 2zM63 87c3-5 9-6 15-5 5 1 3 4-2 4-5 1-10 4-13 1z" /></>,
  reeds: <g fill="none" strokeWidth="3" strokeLinecap="round" stroke="var(--stem)"><path d="M34 94c0-30-4-44-8-58M48 94V22M62 94c0-26 4-38 9-52M40 94c-4-14-12-20-20-24M56 94c4-12 14-18 22-20" /><path stroke="var(--trunk)" strokeWidth="8" d="M26 36l-2-14M48 28V12M71 44l3-14" /></g>,
  lantern: <><circle cx="58" cy="54" r="46" fill="url(#p-glow)" style={{opacity: 'calc(.45 + var(--lit)*.5)'}} /><path stroke="var(--post)" strokeWidth="5" strokeLinecap="round" fill="none" d="M30 94V20c0-8 28-8 28 4v8" /><path fill="var(--gold)" d="M46 32h24l5 10H41z" /><path fill="var(--lamp)" stroke="var(--gold)" strokeWidth="2.5" strokeLinejoin="round" d="M43 42h30l-4 24H47z" /><path fill="var(--gold)" d="M46 66h24v5H46z" /></>,
}
const ALONG = {river: ['reeds', 'stones', 'tulips', 'spruce'], carpet: ['yurt', 'tulips', 'lantern', 'spruce']} as const

export type Bed = keyof typeof ALONG
/** Дорога уроков: «Чистота» по камням через реку, остальные ступени по ковровой дорожке. stops по порядку, goal последняя остановка. */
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
        {goal && bed === 'carpet' && <svg className="gate" viewBox="-150 -206 300 212" style={place(n - 1)}><Mosque /></svg>}
      </div>
      <ol>{stops.map((stop, i) => <li key={i} className={`stop ${narrow.points[i]!.side}`} style={place(i)}>{stop}</li>)}</ol>
      {goal && <div className={`stop goal ${narrow.points[n - 1]!.side}`} style={place(n - 1)}>{goal}</div>}
    </div>
  )
}
