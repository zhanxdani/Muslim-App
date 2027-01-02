'use client'
import {t} from '@/i18n/ru'
import {useProgress, useReady} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {around} from '@/zakat/year'
import Link from 'next/link'

const NEAR = 30, z = t.zakat
/** Дверь в «Закят». Без always стоит только в последние тридцать дней перед днём, который человек сам записал. */
export function ZakatStrip({always = false}: {always?: boolean}) {
  const [{zakat}] = useProgress(), today = useToday(), ready = useReady(), days = ready && zakat && today ? around(zakat, today).days : null, near = days !== null && days <= NEAR
  if (!always && !near) return null
  return (
    <Link href="/zakyat/" className="dua-strip zak-strip">
      <svg className="zak-sign" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M46 58C46 44 46 34 44 20M46 58c-1-10-6-18-13-23M46 58c1-9 5-15 11-19" fill="none" stroke="#c98a1e" strokeWidth="2.600" strokeLinecap="round" />
        {[[44, 21, -6], [33, 36, -42], [57, 40, 36]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`} fill="#f2ba38" stroke="#b87812" strokeWidth=".800">{[0, 1, 2].map(n => <path key={n} d={`M0 ${-n * 5}c5-1 7-5 6-10-4 1-7 5-6 10zM0 ${-n * 5}c-5-1-7-5-6-10 4 1 7 5 6 10z`} />)}</g>)}
        {[52, 43, 34].map(y => <g key={y}><ellipse cx="18" cy={y + 3} rx="15" ry="5.500" fill="#c98a1e" /><ellipse cx="18" cy={y} rx="15" ry="5.500" fill="#f8c840" stroke="#b87812" strokeWidth="1.200" /></g>)}
      </svg>
      <span data-wait={always && !ready ? 'yes' : 'no'}><b>{near ? (days ? z.strip.days(days) : z.today) : z.title}</b><span>{near ? z.strip.near : z.strip.text}</span></span>
      <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  )
}
