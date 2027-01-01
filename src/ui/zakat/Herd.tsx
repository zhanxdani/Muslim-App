'use client'
import {useId, useLayoutEffect, useRef, useState} from 'react'
import type {Zakat} from '@/content/schema'
import {t} from '@/i18n/ru'
import {camels, cattle, flock, herdText} from '@/zakat/herd'
import {format, parse} from '@/zakat/number'
import type {Money} from '@/zakat/price'
import {Choice} from '../Choice'
import {Amount} from './Amount'

const z = t.zakat, KINDS = ['sheep', 'cattle', 'horses', 'camels'] as const
type Kind = (typeof KINDS)[number]
/** Что отдают: ответ, когда закят есть, или пояснение, когда его нет. */
function answer(kind: Kind, n: number, herd: Rules, nisab: number, part: number, money: Money): {what?: string; none?: string} {
  if (!n) return {}
  if (kind === 'horses') return n >= nisab ? {what: z.sum(Math.ceil(n / part), money)} : {none: z.toNisab(z.sum(nisab - n, money))}
  if (kind === 'sheep') { const {name, rows, step} = herd.sheep, heads = flock(n, rows, step); return heads ? {what: heads > 1 ? `${name} × ${format(heads)}` : name} : {none: z.fewer(rows[0]![0])} }
  if (kind === 'cattle') { const {names, one, two} = herd.cattle, sets = cattle(n, one, two); return sets.length ? {what: herdText(sets, names)} : {none: z.fewer(one)} }
  const {rows, last, over} = herd.camels, row = camels(n, rows, last)
  return row === 'ask' ? {none: over} : row ? {what: row} : {none: z.fewer(rows[0]![0])}
}
export type Rules = Omit<Zakat['herd'], 'sources'>
export function Herd({herd, nisab, part, money}: {herd: Rules; nisab: number; part: number; money: Money}) {
  const id = useId(), [kind, setKind] = useState<Kind>('sheep'), [heads, setHeads] = useState(''), [worth, setWorth] = useState(''), pen = useRef<HTMLDivElement>(null)
  // животное успели выбрать раньше, чем страница проснулась
  useLayoutEffect(() => { const early = [...pen.current!.querySelectorAll<HTMLInputElement>('input[type=radio]')].findIndex(r => r.checked); if (early > 0) setKind(KINDS[early]!) }, [])
  const horses = kind === 'horses', {what, none} = answer(kind, parse(horses ? worth : heads), herd, nisab, part, money)
  return (
    <section className="zak-herd" aria-labelledby={`${id}h`}>
      <div><h2 id={`${id}h`}>{z.herd}</h2><p>{herd.text}</p></div>
      <div className="zak-pen" ref={pen}>
        <Choice name="herd" legend={z.whom} value={kind} onChange={setKind} options={KINDS.map(k => [k, z.kinds[k]])} />
        <div className="zak-heads">
          <label htmlFor={id}>{horses ? z.worthAll : z.heads}</label>
          {horses ? <Amount key="worth" id={id} hint={`${id}n`} unit={z.unit[money]} value={worth} onChange={setWorth} /> : <Amount key="heads" id={id} hint={`${id}n`} parts={0} digits={5} value={heads} onChange={setHeads} />}
        </div>
        <p id={`${id}n`} className="soft">{horses ? herd.horses : kind === 'camels' ? '' : herd[kind].note}</p>
        <div role="status" className="zak-out">{what ? <><p>{z.give}</p><p className="zak-num">{what}</p>{!horses && <p className="soft">{herd.pay}</p>}</> : none && <p className="zak-num">{none}</p>}</div>
      </div>
    </section>
  )
}
