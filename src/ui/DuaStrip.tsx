'use client'
import type {DuaGroup} from '@/content/schema'
import {useMoment} from '@/dua/useMoment'
import {t} from '@/i18n/ru'
import {Rosary} from './Beads'
import Link from 'next/link'

/** Дверь в «Дуа и зикр». byHour: какие полки есть, тогда ведёт сразу к словам этого часа. */
export function DuaStrip({byHour}: {byHour?: DuaGroup[]}) {
  const moment = useMoment(), now = moment && moment !== 'zikr' && byHour?.includes(moment) ? moment : null
  return (
    <Link href={now ? `/dua/${now}/` : '/dua/'} className="dua-strip">
      <Rosary />
      <span data-wait={byHour && !moment ? 'yes' : 'no'}><b>{t.dua.strip[now ?? 'zikr']}</b><span>{now ? t.dua.stripNow : t.dua.stripText}</span></span>
      <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </Link>
  )
}
