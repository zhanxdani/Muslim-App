import {useId} from 'react'
import {t} from '@/i18n/ru'
import type {Award} from '@/progress/awards'
import {STAR8} from './Tally'

/** Знак внутри звезды. Людей и животных здесь нет. */
const SIGN: Record<Award, string> = {
  first: 'M6 21V4M6 5c4-3 7 2 12-1v8c-5 3-8-2-12 1',
  ten: 'M12 7c-2.500-2-5-2.500-8-2.500v13c3 0 5.500.5 8 2.500 2.500-2 5-2.500 8-2.500v-13c-3 0-5.500.5-8 2.500zm0 0v13',
  thirty: 'M4 19h16M5 15h14M7 11h10M9 7h6M12 4v3',
  intro: 'M5 21V11c0-4 3-6 7-9 4 3 7 5 7 9v10M9 21v-8c0-2 1.500-3 3-4 1.500 1 3 2 3 4v8',
  faith: 'M12 3v3M8 8h8l2 6-2 5H8l-2-5zM9 21h6M12 11v5',
  purity: 'M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3zM9 15a3 3 0 0 0 3 3',
  prayer: 'M3 21h18M5 21v-8h14v8M7 13c0-4 5-5 5-8 0 3 5 4 5 8M10 21v-3a2 2 0 0 1 4 0v3',
  life: 'M4 11l8-7 8 7M6 10v10h12V10M12 17c-2-1.500-3-2.500-3-3.800a1.600 1.600 0 0 1 3-.8 1.600 1.600 0 0 1 3 .8c0 1.300-1 2.300-3 3.800z',
  week: 'M12 3v2M8 7h8l1.500 6L16 18H8l-1.500-5zM9 21h6M12 10v5',
  month: 'M19 14.500A8 8 0 1 1 10.500 4a6.500 6.500 0 0 0 8.500 10.500z',
  review: 'M20 11a8 8 0 0 0-14.500-3.500M4 4v4h4M4 13a8 8 0 0 0 14.500 3.500M20 20v-4h-4',
}
const TONE: Record<Award, string> = {first: 'sun', ten: 'sun', thirty: 'sun', intro: 'leaf', faith: 'sky', purity: 'water', prayer: 'rug', life: 'dawn', week: 'night', month: 'night', review: 'water'}

export function Medal({id, on}: {id: Award; on: boolean}) {
  const k = useId()
  return (
    <svg className="medal" data-tone={TONE[id]} data-on={on || undefined} viewBox="-4 -4 108 112" aria-hidden="true">
      <defs><linearGradient id={k} x2=".5" y2="1"><stop offset="0" stopColor="var(--a)" /><stop offset="1" stopColor="var(--b)" /></linearGradient></defs>
      {on && <path className="edge" d={STAR8} transform="translate(0 6)" />}
      <path className="body" style={on ? {fill: `url(#${k})`} : undefined} d={STAR8} />
      <circle className="disc" cx="50" cy="50" r="29" />
      <path className="sign" transform="translate(26 26) scale(2)" d={SIGN[id]} />
    </svg>
  )
}
export const Medals = ({ids, has}: {ids: readonly Award[]; has: readonly Award[]}) => (
  <ul className="medals">
    {ids.map(id => <li key={id}><Medal id={id} on={has.includes(id)} /><span>{t.awards.names[id]}<span className="sr">: {has.includes(id) ? t.awards.yes : t.awards.no}</span></span></li>)}
  </ul>
)
