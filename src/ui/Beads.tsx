import {useId, type CSSProperties, type ReactNode} from 'react'
import type {DuaGroup} from '@/content/schema'
import {beadAt, beadsSeen, big} from '@/dua/beads'
import {STONE} from '@/dua/look'

/** Нить во всю ширину: дуга y = −x², растянутая в --sag раз. */
const Thread = () => <svg className="thread" width="1" height="1" aria-hidden="true"><path d="M-900-810000Q0 810000 900-810000" /></svg>
/** Нить чёток. Одно касание переносит одну бусину через просвет. */
export function Beads({at, total = Infinity, stone = 'amber', reach}: {at: number; total?: number; stone?: string; reach?: number}) {
  return (
    <span className="beads" data-stone={stone} aria-hidden="true">
      <Thread />
      {beadsSeen(at, total, reach).map(i => { const x = beadAt(i, at); return <i key={i} data-big={big(i) || undefined} style={{'--x': x, '--y': x * x} as CSSProperties} /> })}
    </span>
  )
}
/** Один камень на нитке: знак полки. */
export const OneStone = ({group}: {group: DuaGroup}) => <span className="beads" aria-hidden="true"><Thread /><Stone group={group} /></span>

const ICONS: Record<DuaGroup, ReactNode> = {
  morning: <><path d="M4 18h16M7 18a5 5 0 0 1 10 0" /><path d="M12 5v4M4.500 9.500l2.300 2.300M19.500 9.500l-2.300 2.300" /></>,
  after: <path d="M5 21v-9c0-4 5-5 7-9 2 4 7 5 7 9v9zM9 21v-6a3 3 0 0 1 6 0v6" />,
  evening: <><path d="M4 17h16M7 17a5 5 0 0 1 10 0M8 21h8" /><path d="M12 4v5M9.500 7l2.500 2.500L14.500 7" /></>,
  sleep: <path d="M19 14.500A8 8 0 1 1 10 4.500a6.500 6.500 0 0 0 9 10zM17 4v4M15 6h4" />,
  mosque: <path d="M4 21h16M6 21v-7c0-3 4.500-4 6-7.500 1.500 3.500 6 4.500 6 7.500v7M10 21v-4a2 2 0 0 1 4 0v4M12 3v1" />,
  home: <path d="M4 11.500L12 4l8 7.500M6.500 10v10h11V10M10.500 20v-5h3v5" />,
  food: <path d="M3.500 12h17c0 4-2.500 7-5.500 8H9c-3-1-5.500-4-5.500-8zM9 9c-1.500-1.700 1.500-2.600 0-4.500M14.500 9c-1.500-1.700 1.500-2.600 0-4.500" />,
  hard: <path d="M7 15a4 4 0 0 1 .4-8A5.500 5.500 0 0 1 18 8.200 3.500 3.500 0 0 1 17.500 15zM8.500 18l-1 2.500M12.500 18l-1 2.500M16.500 18l-1 2.500" />,
  people: <path d="M9 11.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600zM3 20c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M16 5.300a3.200 3.200 0 0 1 0 6M18 14.800c2 .8 3 2.600 3 5.200" />,
  ask: <path d="M11 20.500c-4-1-6.500-4-6.500-8V7.500c1.700 0 2.500 1 2.500 2.500v2c2.500 0 4 1.800 4 4.500zM13 20.500c4-1 6.500-4 6.500-8V7.500c-1.700 0-2.500 1-2.500 2.500v2c-2.500 0-4 1.800-4 4.500zM12 3v4" />,
  forgive: <path d="M12 3c4 5 6.300 8 6.300 11.400a6.300 6.300 0 0 1-12.600 0C5.700 11 8 8 12 3zM9 14.500a3 3 0 0 0 3 3" />,
  zikr: <><g fill="currentColor" stroke="none"><circle cx="12.0" cy="2.4" r="2.2" /><circle cx="16.9" cy="4.5" r="2.2" /><circle cx="19.0" cy="9.4" r="2.2" /><circle cx="16.9" cy="14.3" r="2.2" /><circle cx="7.1" cy="14.3" r="2.2" /><circle cx="5.0" cy="9.4" r="2.2" /><circle cx="7.1" cy="4.5" r="2.2" /><circle cx="12" cy="16.600" r="1.700" /></g><path d="M12 18v4.500M9.500 19.800v2.500M14.500 19.800v2.500" strokeWidth="1.700" /></>,
  ramadan: <path d="M19 14.500A8 8 0 1 1 10 4.500a6.500 6.500 0 0 0 9 10z" />,
}
/** Камень с вырезанным знаком. */
export const Stone = ({group}: {group: DuaGroup}) => <span className="stone" data-stone={STONE[group]} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round">{ICONS[group]}</svg></span>
/** Связка чёток с кистью: знак двери в раздел. */
export function Rosary() {
  const k = useId()
  return (
    <svg className="rosary-sign" viewBox="0 0 64 78" data-stone="amber" aria-hidden="true">
      <defs><radialGradient id={k} cx=".36" cy=".3" r=".75"><stop offset="0" stopColor="var(--b1)" /><stop offset=".5" stopColor="var(--b2)" /><stop offset="1" stopColor="var(--b3)" /></radialGradient></defs>
      <ellipse cx="32" cy="26.500" rx="23" ry="23.500" fill="none" stroke="#7a4a2a" strokeWidth="1.500" />
      {RING.map(([x, y]) => <circle key={x * 100 + y} cx={x} cy={y} r="4.100" fill={`url(#${k})`} />)}
      <path d="M32 58l-4.500 17M32 58l-1.500 18.500M32 58l1.500 18.500M32 58l4.500 17" stroke="#c2452a" strokeWidth="2" strokeLinecap="round" fill="none" />
      <rect x="28.500" y="45" width="7" height="14" rx="3.500" fill="#e3a62c" /><path d="M29 50h6M29 54h6" stroke="#8a5510" strokeWidth="1.200" />
    </svg>
  )
}
const RING = [[24.1, 48.6], [17.2, 44.5], [12.1, 38.3], [9.3, 30.6], [9.3, 22.4], [12.1, 14.7], [17.2, 8.5], [24.1, 4.4], [32.0, 3.0], [39.9, 4.4], [46.8, 8.5], [51.9, 14.8], [54.7, 22.4], [54.7, 30.6], [51.9, 38.2], [46.8, 44.5], [39.9, 48.6]] as const
