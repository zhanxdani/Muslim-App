'use client'
import {t} from '@/i18n/ru'
import {useReady} from '@/progress/store'
import {qiblaFrom, windOf} from '@/qibla/where'
import Link from '../Go'
import {useCity} from '../useTimes'
import {Kaaba} from './Kaaba'
import {useSwing} from './useSwing'

/** Дверь в «Киблу». Если город известен, коврик уже повёрнут куда нужно и сторона названа. */
export function QiblaStrip() {
  const {city, none} = useCity(), known = useReady() && (city || none), bearing = city ? qiblaFrom(Number(city.lat), Number(city.lng)).bearing : null, swing = useSwing(bearing ?? 225)
  return (
    <Link href="/kibla/" className="dua-strip qib-strip">
      <svg className="qib-sign" viewBox="-40 -40 80 80" aria-hidden="true">
        <circle r="37" fill="var(--lapis)" stroke="var(--gilt)" strokeWidth="2.500" /><circle r="28" fill="var(--h1)" />
        {[0, 90, 180, 270].map(a => <path key={a} d="M0-35v5" transform={`rotate(${a})`} stroke="var(--gilt)" strokeWidth="3" />)}
        <g className="aim" style={{transform: `rotate(${swing}deg)`}}><rect x="-8" y="-12" width="16" height="27" rx="2" fill="var(--rug)" stroke="var(--rug-line)" strokeWidth="2" /><path d="M-4 11V0c0-4 3-4 4-7 1 3 4 3 4 7v11z" fill="var(--rug-line)" />
          <g transform="translate(0 -25)"><g className="aim" style={{transform: `rotate(${-swing}deg)`}}><g transform="scale(.36)"><Kaaba /></g></g></g></g>
      </svg>
      <span><b>{t.qibla.title}</b><span data-wait={known ? 'no' : 'yes'}>{bearing === null ? t.qibla.strip : t.qibla.from(windOf(bearing), Math.round(bearing)).replace(/^[^:]+: /, '')}</span></span>
      <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  )
}
