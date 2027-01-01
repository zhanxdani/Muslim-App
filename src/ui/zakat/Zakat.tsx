'use client'
import {useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode} from 'react'
import type {Zakat} from '@/content/schema'
import {t} from '@/i18n/ru'
import {count, type Have, type Lot} from '@/zakat/count'
import {format, parse} from '@/zakat/number'
import {moneyFor, PRICE, priceIn, USUAL as MONEYS, type Money} from '@/zakat/price'
import {useProgress, useReady} from '@/progress/store'
import {Choice} from '../Choice'
import {SkyBand} from '../scene/Land'
import {Amount} from './Amount'
import {Coins} from './Coins'
import {Day} from './Day'
import {Herd, type Rules as HerdRules} from './Herd'
import {landOf} from '../useTimes'
import {usePrice} from './usePrice'

const z = t.zakat, COINS = 40
/** Пробы, где металла не меньше половины. Меньшие в расчёт не предлагаем: о них спрашивают имама. */
const FINENESS = {gold: [999, 958, 916, 900, 875, 850, 750, 585, 500], silver: [999, 960, 925, 916, 900, 875, 830, 800]}, USUAL = {gold: 585, silver: 925}, LOTS = 4
type Kind = 'gold' | 'silver'
/** «1 сом = 5,28 ₸». Мелкие деньги называем сотнями, иначе курс превратится в нули. */
const rateOf = (rate: number, money: Money) => { const many = rate < .1 ? 100 : 1; return `${z.exact(many, money)} = ${z.exact(Math.round(rate * many * 100) / 100, 'kzt')}` }
type Typed = {grams: string; fineness: number}
type Lots = Record<Kind, Typed[]>
type Sums = Record<'money' | 'goods' | 'lent' | 'debts', string>
const lots = (list: Typed[]): Lot[] => list.map(l => ({grams: parse(l.grams), fineness: l.fineness}))

export type Rules = {nisab: Omit<Zakat['nisab'], 'sources'>; fields: Omit<Zakat['fields'][number], 'sources'>[]; skip: Omit<Zakat['skip'], 'sources'>; year: string; herd: HerdRules}

function Metal({kind, title, hint, list, set, worth, money}: {kind: Kind; title: string; hint: string; list: Typed[]; set: (f: (list: Typed[]) => Typed[]) => void; worth: number; money: Money}) {
  const id = useId(), box = useRef<HTMLDivElement>(null), go = useRef<number | null>(null), put = (i: number, part: Partial<Typed>) => set(was => was.map((l, n) => (n === i ? {...l, ...part} : l)))
  // пробу успели выбрать раньше, чем страница проснулась
  useLayoutEffect(() => { box.current!.querySelectorAll('select').forEach((s, i) => put(i, {fineness: Number(s.value)})) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // нажатая кнопка исчезла вместе со строкой: ведём в новое или соседнее поле
  useLayoutEffect(() => { if (go.current !== null) box.current!.querySelectorAll('input')[Math.min(go.current, list.length - 1)]?.focus(); go.current = null }, [list.length])
  return (
    <div className="zak-row" role="group" aria-labelledby={`${id}t`}>
      <div><p className="zak-name" id={`${id}t`}>{title}</p><p className="soft" id={`${id}h`}>{hint}</p></div>
      <div className="zak-lots" ref={box}>
        {list.map((l, i) => (
          <div key={i} className="zak-lot">
            <Amount label={z.gramsOf(title)} hint={`${id}h`} unit={z.grams} kind="weight" digits={6} value={l.grams} onChange={grams => put(i, {grams})} />
            <select aria-label={z.finenessOf(title)} value={l.fineness} onChange={e => put(i, {fineness: Number(e.target.value)})}>{FINENESS[kind].map(f => <option key={f} value={f}>{z.fineness(f)}</option>)}</select>
            {list.length > 1 && <button type="button" className="zak-less" aria-label={z.less(z.fineness(l.fineness))} onClick={e => { if (!e.detail) go.current = i; set(was => was.filter((_, n) => n !== i)) }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
          </div>
        ))}
        <p className="zak-worth">{worth > 0 && z.worth(z.sum(worth, money))}</p>
        {list.length < LOTS && list.every(l => parse(l.grams)) && <button type="button" className="link" onClick={() => { go.current = list.length; set(was => [...was, {grams: '', fineness: USUAL[kind]}]) }}>{z.more}</button>}
      </div>
    </div>
  )
}
/** Расчёт закята. Числа человека живут только здесь, пока открыта страница: их никуда не отправляют и не записывают. */
export function ZakatPage({rules, children}: {rules: Rules; children?: ReactNode}) {
  const id = useId(), bank = usePrice(), {nisab: {gold: grams, silver: silverGrams, fineness, part, text}} = rules
  const [sums, setSums] = useState<Sums>({money: '', goods: '', lent: '', debts: ''}), [metal, setMetal] = useState<Lots>({gold: [{grams: '', fineness: USUAL.gold}], silver: [{grams: '', fineness: USUAL.silver}]})
  const [own, setOwn] = useState<Partial<Record<Kind, string>>>({}), ownGold = parse(own.gold ?? ''), ownSilver = parse(own.silver ?? '')
  const [{cityId}] = useProgress(), ready = useReady(), [chosen, setChosen] = useState<Money | null>(null), home = moneyFor(ready ? landOf(cityId) : null), moneys = MONEYS.includes(home) ? MONEYS : [home, ...MONEYS], money = chosen ?? home, now = priceIn(bank, money), say = (n: number) => z.sum(n, money), form = useRef<HTMLFormElement>(null)
  // своя цена грамма названа в прежних деньгах: вместе с ними и уходит
  const change = (m: Money) => { setChosen(m); setOwn({}) }
  // деньги успели выбрать раньше, чем страница проснулась
  useLayoutEffect(() => { const early = [...form.current!.querySelectorAll<HTMLInputElement>('input[name=money]')].findIndex(r => r.checked); if (early > 0) setChosen(MONEYS[early]!) }, [])
  const have = useMemo<Have>(() => ({money: parse(sums.money), goods: parse(sums.goods), lent: parse(sums.lent), debts: parse(sums.debts), gold: lots(metal.gold), silver: lots(metal.silver)}), [sums, metal])
  const price = {gold: ownGold || now.gold, silver: ownSilver || now.silver}, sum = count(have, price, {gold: grams, silver: silverGrams, fineness, part})
  const all = sum.net + sum.rows.debts, rows = sum.rows, together = rows.money + rows.gold + rows.silver + rows.goods + rows.lent, empty = !together && !rows.debts
  const lit = empty || sum.by ? COINS : Math.floor(sum.share * COINS), left = sum.metal ? z.gramsLeft(format(sum.left)) : say(sum.left)
  return (
    <>
      <SkyBand shared className="top zak-top">
        <div className="wrap">
          <h1>{z.title}</h1>
          <div className="zak-nisab" data-coin={ready || undefined}>
            <p>{z.nisab}</p>
            <p className="big">{say(sum.nisab)}</p>
            <p>{ownGold ? z.basisOwn(grams, fineness) : z.basis(grams, fineness, z.date(bank.date), money)}</p>
          </div>
          <Coins lit={lit} full={empty || !!sum.by} label={empty || sum.by ? z.coins : z.coinsLit(lit)} />
        </div>
      </SkyBand>
      <div className="wrap zak-calc">
        <form className="card zak-form" data-coin={ready || undefined} autoComplete="off" ref={form} aria-labelledby={`${id}have`} onSubmit={e => e.preventDefault()}>
          <h2 id={`${id}have`}>{z.have}</h2>
          <p>{z.secret}</p>
          <Choice name="money" legend={z.money} value={money} onChange={change} options={moneys.map(m => [m, z.moneys[m]])} />
          {rules.fields.map(({id: f, title, hint}) => f === 'gold' || f === 'silver'
            ? <Metal key={f} kind={f} title={title} hint={hint} list={metal[f]} set={change => setMetal(was => ({...was, [f]: change(was[f])}))} worth={rows[f]} money={money} />
            : (
              <div key={f} className="zak-row" data-minus={f === 'debts' || undefined}>
                <div><label className="zak-name" htmlFor={`${id}${f}`}>{title}</label><p className="soft" id={`${id}${f}h`}>{hint}</p></div>
                <Amount id={`${id}${f}`} hint={`${id}${f}h`} unit={z.unit[money]} value={sums[f]} onChange={v => setSums(was => ({...was, [f]: v}))} />
              </div>
            ))}
          <details className="zak-price">
            <summary>{z.price(z.exact(price.gold, money), z.exact(price.silver, money))}</summary>
            <p>{z.priceText(z.date(bank.date), z.date(PRICE.date), money === 'kzt' ? '' : rateOf(bank.rates[money], money))} <a href="https://nationalbank.kz/ru/gold/zoloto">{z.bank}</a></p>
            <div>{(['gold', 'silver'] as const).map(k => <div key={k}><label htmlFor={`${id}p${k}`}>{z.gram[k]}</label><Amount id={`${id}p${k}`} unit={z.unit[money]} digits={7} value={own[k] ?? format(now[k])} onChange={v => setOwn(was => ({...was, [k]: v}))} /></div>)}</div>
          </details>
          {!empty && (
            <dl className="zak-math">
              <div><dt>{z.together}</dt><dd>{say(together)}</dd></div>
              {rows.debts > 0 && <><div><dt>{z.minus}</dt><dd>−{say(rows.debts)}</dd></div><div><dt>{z.net}</dt><dd>{say(sum.net)}</dd></div></>}
              {sum.metal ? <div><dt>{z.metal[sum.metal.kind]}</dt><dd>{z.gramsOfNisab(format(sum.metal.grams), sum.metal.of)}</dd></div> : <div><dt>{z.nisab}</dt><dd>{say(sum.nisab)}</dd></div>}
              {sum.by && <div><dt>{z.part}</dt><dd>{say(sum.due)}</dd></div>}
            </dl>
          )}
        </form>
        <div className="zak-side">
          <div className="zak-sum" data-due={!!sum.by || undefined}>
            <div role="status">
              {empty ? <><p className="zak-num">{z.empty}</p><p className="soft">{z.emptyText}</p></>
                : sum.by ? <><p>{z.give}</p><p className="zak-num">{say(sum.due)}</p><p className="soft">{z.partOf(say(sum.net))}</p>{sum.by !== 'sum' && <p className="soft">{z.enough[sum.by](rules.nisab[sum.by])}</p>}</>
                : <><p className="zak-num">{z.none}</p><p className="soft">{z.toNisab(left)}</p></>}
            </div>
            {!empty && !sum.by && <div className="zak-bar" aria-hidden="true"><i style={{scale: `${sum.share} 1`}} /></div>}
            {sum.by && <a href="#when">{z.when}?</a>}
          </div>
          <section className="zak-skip" aria-labelledby={`${id}skip`}>
            <h2 id={`${id}skip`}>{rules.skip.title}</h2>
            <ul>{rules.skip.points.map(p => <li key={p}>{p}</li>)}</ul>
          </section>
        </div>
      </div>
      <div className="wrap zak-rest">
        <section className="zak-what" aria-labelledby={`${id}what`}><h2 id={`${id}what`}>{z.what}</h2><p>{text}</p></section>
        <Day text={rules.year} />
        <Herd herd={rules.herd} nisab={sum.nisab} part={part} money={money} />
        {children}
      </div>
    </>
  )
}
