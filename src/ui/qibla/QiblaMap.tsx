'use client'
import {useEffect, useMemo, useState} from 'react'
import {t} from '@/i18n/ru'
import {frame, loadLand, soil, type Coast} from '@/qibla/land'
import {Kaaba} from './Kaaba'

const PAD = 84
/** Длинное название уходит в сторону Мекки, чтобы не обрезаться о край. */
const LONG = 11
/** Дорога до Мекки: город в середине кругов, прямая линия и есть кратчайшая дорога. Масштаб свой для каждого города. */
export function QiblaMap({lat, lng, city}: {lat: number; lng: number; city: string}) {
  const [coasts, setCoasts] = useState<Coast[] | null>(null)
  useEffect(() => { let left = false; loadLand().then(c => { if (!left) setCoasts(c) }, () => { /* без берегов остаётся дорога и круги */ }); return () => { left = true } }, [])
  const {x, y, rings, scale} = useMemo(() => frame(lat, lng), [lat, lng]), coast = useMemo(() => coasts && soil(coasts, lat, lng, scale), [coasts, lat, lng, scale])
  const w = Math.abs(x) + PAD * 2, h = Math.abs(y) + PAD * 2, side = city.length <= LONG || Math.abs(x) < PAD ? 0 : x < 0 ? -1 : 1, up = y < 0
  return (
    <svg className="qib-map" viewBox={`${Math.min(x, 0) - PAD} ${Math.min(y, 0) - PAD} ${w} ${h}`} role="img" aria-label={t.qibla.mapLabel(city)}>
      {coast && <path className="soil" d={coast} fillRule="evenodd" />}
      <g className="rings">{rings.map(r => <circle key={r} r={r} />)}</g>
      <path className="route-glow" d={`M0 0L${x} ${y}`} /><path className="route" d={`M0 0L${x} ${y}`} pathLength={Math.hypot(x, y)} />
      <circle className="qib-home" r="8" />
      <text x={side * (10 - PAD)} y={up ? 36 : -18} textAnchor={side ? (side < 0 ? 'end' : 'start') : 'middle'}>{city}</text>
      <g transform={`translate(${x} ${y}) scale(.8)`}><Kaaba /></g>
      <text x={x} y={up ? y - 32 : y + 46} textAnchor="middle">{t.qibla.mecca}</text>
    </svg>
  )
}
