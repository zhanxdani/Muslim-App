'use client'
import {useMemo} from 'react'
import {t} from '@/i18n/ru'
import {LAND} from '@/qibla/land'
import {KAABA, onMap} from '@/qibla/where'
import {Kaaba} from './Kaaba'

/** Одна единица рисунка: 10 километров. */
const SCALE = 10, PAD = 84
/** Казахстан к северо-востоку от Мекки, поэтому город всегда справа. Длинное название уходит влево, чтобы не обрезаться о край. */
const LONG = 11
/** Дорога до Мекки: город в середине кругов, прямая линия и есть кратчайшая дорога. */
export function QiblaMap({lat, lng, city}: {lat: number; lng: number; city: string}) {
  const {coast, mecca: [x, y]} = useMemo(() => {
    const spot = (a: number, b: number) => onMap([lat, lng], a, b).map(v => Math.round(v / SCALE)) as [number, number]
    return {coast: LAND.map(r => `M${r.map(([a, b]) => spot(a, b).join(' ')).join('L')}z`).join(''), mecca: spot(...KAABA)}
  }, [lat, lng])
  const w = Math.abs(x) + PAD * 2, h = Math.abs(y) + PAD * 2, long = Math.hypot(x, y)
  return (
    <svg className="qib-map" viewBox={`${Math.min(x, 0) - PAD} ${Math.min(y, 0) - PAD} ${w} ${h}`} role="img" aria-label={t.qibla.mapLabel(city)}>
      <path className="soil" d={coast} fillRule="evenodd" />
      <g className="rings">{[1, 2, 3, 4, 5, 6].map(n => <circle key={n} r={n * 1000 / SCALE} />)}</g>
      <path className="route-glow" d={`M0 0L${x} ${y}`} /><path className="route" d={`M0 0L${x} ${y}`} pathLength={long} />
      <circle className="qib-home" r="8" />
      <text x={city.length > LONG ? PAD - 10 : 0} y="-18" textAnchor={city.length > LONG ? 'end' : 'middle'}>{city}</text>
      <g transform={`translate(${x} ${y}) scale(.8)`}><Kaaba /></g>
      <text x={x} y={y + 46} textAnchor="middle">{t.qibla.mecca}</text>
    </svg>
  )
}
