import type {CSSProperties, ReactNode} from 'react'
import {Mosque, Spruce, Yurt} from './Land'
import {trail} from './trail'

/** Мелочи по сторонам дороги. */
const THINGS: Record<string, ReactNode> = {
  spruce: <><Spruce x={38} y={92} k={.95} /><Spruce x={66} y={96} k={.62} /></>,
  yurt: <Yurt x={50} y={88} k={.86} />,
  tulips: <g strokeWidth="3" fill="none" strokeLinecap="round" stroke="var(--stem)"><path d="M30 92c0-16-4-24-6-34M52 94V48M74 92c0-14 3-22 6-30M52 80c-10-2-14-10-16-18M52 84c10-2 14-10 16-18" /><g stroke="none" fill="var(--tulip)"><path d="M14 42c6 2 6 4 10-2 4 6 4 4 10 2 1 12-4 18-10 18s-11-6-10-18zM41 28c7 2 7 5 11-3 4 8 4 5 11 3 1 14-4 21-11 21s-12-7-11-21zM70 46c6 2 6 4 10-2 4 6 4 4 10 2 1 12-4 18-10 18s-11-6-10-18z" /></g></g>,
  stones: <><g fill="var(--stone)"><ellipse cx="36" cy="78" rx="26" ry="15" /><ellipse cx="72" cy="86" rx="17" ry="10" /></g><g fill="var(--stone-l)"><ellipse cx="32" cy="73" rx="17" ry="8" /><ellipse cx="69" cy="82" rx="11" ry="5" /></g></>,
  reeds: <g fill="none" strokeWidth="3" strokeLinecap="round" stroke="var(--stem)"><path d="M34 94c0-30-4-44-8-58M48 94V22M62 94c0-26 4-38 9-52M40 94c-4-14-12-20-20-24M56 94c4-12 14-18 22-20" /><path stroke="var(--trunk)" strokeWidth="8" d="M26 36l-2-14M48 28V12M71 44l3-14" /></g>,
  lantern: <><path stroke="var(--post)" strokeWidth="5" strokeLinecap="round" fill="none" d="M30 94V20c0-8 28-8 28 4v8" /><path fill="var(--gold)" d="M46 32h24l5 10H41z" /><path fill="var(--lamp)" d="M43 42h30l-4 24H47z" /><path fill="var(--gold)" d="M46 66h24v5H46z" /></>,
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
          {[0, 1, 2, 3].map(k => <path key={k} className={`b${k}`} d={way.d} vectorEffect="non-scaling-stroke" />)}
        </svg>
      ))}
      <div aria-hidden="true">
        {narrow.points.map((p, i) => {
          if (i % 3 === 0 || i === n - 1) return null
          // на телефоне у дальнего края, на широком экране между соседними остановками; на повороте места нет
          const thing = THINGS[ALONG[bed][i % 4]!], a = wide.points[i - 1]!, b = wide.points[i]!
          return <svg key={i} className={a.x === b.x ? 'thing turn' : 'thing'} viewBox="0 0 100 100" style={{'--x': p.x > 50 ? 95 : 5, '--y': p.y, '--X': (a.x + b.x) / 2, '--Y': Math.floor(b.y) + 0.8} as CSSProperties}>{thing}</svg>
        })}
        {goal && bed === 'carpet' && <svg className="gate" viewBox="-150 -206 300 212" style={place(n - 1)}><Mosque /></svg>}
      </div>
      <ol>{stops.map((stop, i) => <li key={i} className={`stop ${narrow.points[i]!.side}`} style={place(i)}>{stop}</li>)}</ol>
      {goal && <div className={`stop goal ${narrow.points[n - 1]!.side}`} style={place(n - 1)}>{goal}</div>}
    </div>
  )
}
