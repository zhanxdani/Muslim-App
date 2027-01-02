'use client'
import {sourceText} from './Times'
import Link from 'next/link'
import {useRef, useState, type CSSProperties} from 'react'
import {config} from '@/config'
import {t} from '@/i18n/ru'
import {addDebt, markFast, owed, setOwed, useProgress, type Progress} from '@/progress/store'
import {addDays} from '@/progress/streak'
import {useToday} from '@/progress/useToday'
import {feast, monthDays, monthFor, MONTHS, type Month} from '@/ramadan/dates'
import {cityName, countryOf} from '@/times/cities'
import {momentOf} from '@/times/next'
import {zoneOf} from '@/times/zone'
import {articleUrl, type Ref} from '@/wiki/links'
import {CityPicker} from './CityPicker'
import {ageAt, Moon} from './Moon'
import {shown} from './stage/list'
import {Stage} from './stage/Stage'
import {CRESCENT, fastState} from './RamadanStrip'
import {SkyBand} from './scene/Land'
import {useSky} from './scene/useSky'
import {useTimes, type Times} from './useTimes'

const r = t.ramadan
const dayMonth = t.dates.dayMonth
const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7
/** Сколько минут после заката наверху стоит «Время ифтара». */
const IFTAR = 30

function Count({state, times, month}: {state: ReturnType<typeof fastState>; times: Times; month: Month}) {
  if (!state) return <div className="count" />
  const {now} = state, of = monthDays(month).length, since = times.state === 'ready' ? Math.floor((times.now.getTime() - momentOf(times.today, 'maghrib', zoneOf(times.city))) / 6e4) : -1
  const iftar = since >= 0 && since < IFTAR && state.date >= month.first && state.date <= month.last
  const place = times.state === 'ready' && <p>{cityName(times.city)}, {times.clock}</p>
  const away = times.state === 'ready' && !['kg', 'kz'].includes(countryOf(times.city)) && <p className="small">{r.away}</p>
  if (iftar) return <div className="count">{place}<p className="big word">{r.iftar}</p><a className="chip" href="#dua">{r.duas}</a>{now.kind === 'feast' && <p className="until">{r.feast}</p>}</div>
  if (now.kind === 'before') return (
    <div className="count">
      <p className="until">{r.until}</p>
      <p className="big">{r.days(now.days)}</p>
      <p>{r.dates(dayMonth(month.first), `${dayMonth(month.last)} ${month.last.slice(0, 4)}`)}</p>
      <p className="small">{r.moved} {r.from} <a href={month.source.kg}>{r.movedKg}</a>, <a href={month.source.kz}>{r.movedKz}</a>.</p>
      {away}
    </div>
  )
  if (now.kind === 'feast') return <div className="count">{place}<p className="big word">{r.feast}</p></div>
  if (now.kind === 'over') return <div className="count"><p className="big word">{r.over}</p><p>{r.overText}</p></div>
  if (now.kind === 'in') return <div className="count"><p className="big word">{r.dayOf(now.n, of)}</p></div>
  return (
    <div className="count">
      {place}
      <p className="big">{t.times.left(now.inMinutes)}</p>
      <p className="until">{now.kind === 'day' ? r.toIftar(now.at) : r.toDawn(now.at)}</p>
      <p>{r.dayOf(now.n, of)}</p>
      {away}
    </div>
  )
}
/** Весь месяц на одном небе: каждый день это луна, какой её видно вечером. */
function Moons({month, today, chosen, fasts, onChoose}: {month: Month; today: string | null; chosen: string; fasts: Progress['fasts']; onChoose: (date: string) => void}) {
  const cell = (date: string, last: boolean) => {
    const long = dayMonth(date), [n, name] = t.dates.parts(date), short = date === month.first || n === '1' || last ? `${n} ${name.slice(0, 3)}` : n, was = fasts[date]
    return (
      <button key={date} type="button" aria-pressed={date === chosen} aria-current={date === today ? 'date' : undefined} data-was={was} onClick={() => onChoose(date)}
        style={date === month.first ? {gridColumnStart: weekday(date) + 1} as CSSProperties : undefined}>
        {last ? <svg className="moon star8" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10 2.900-7.100H7.100V-2.900L10 0 7.100 2.900V7.100H2.900L0 10-2.900 7.100H-7.100V2.900L-10 0-7.100-2.900V-7.100H-2.900z" /></svg> : <Moon date={date} />}
        {date === month.kadyr && <svg className="spark" viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0-6C.500-1.500 1.500-.500 6 0 1.500.500.500 1.500 0 6-.500 1.500-1.500.500-6 0-1.500-.500-.500-1.500 0-6z" /></svg>}
        <span aria-hidden="true">{short}</span><i className="sr">{`${long}${was ? `, ${was === 'kept' ? r.keptSaid : r.missedSaid}` : ''}`}</i>
      </button>
    )
  }
  // пояснение встаёт в пустые клетки последней недели, а если их мало, то строкой ниже
  const free = (7 - (weekday(month.first) + monthDays(month).length + 1) % 7) % 7
  return (
    <div className="moons">
      <p className="week" aria-hidden="true">{r.week.map(d => <span key={d}>{d}</span>)}</p>
      <div role="group" aria-label={r.moons}>{[...monthDays(month), feast(month)].map(d => cell(d, d > month.last))}<p className="small" style={{gridColumn: `span ${free > 3 ? free : 7} / -1`}}>{r.moonsText}</p></div>
    </div>
  )
}
/** На телефоне карточка дня ниже лун: после касания экран подвигается ровно настолько, чтобы стало видно и её. */
const show = (box: HTMLElement | null) => requestAnimationFrame(() => box?.scrollIntoView({block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}))
function Day({date, month, times, today, articles}: {date: string; month: Month; times: Times; today: string | null; articles: Ref[]}) {
  const [{fasts}, update] = useProgress(), [picking, setPicking] = useState(false), holiday = date > month.last
  const ready = times.state === 'ready' && !holiday ? times : null, at = ready?.day(date)
  const link = (id: string, name: string) => (articles.some(a => a.id === id) ? <Link href={articleUrl(id)} prefetch={false}>{name}</Link> : name)
  return (
    <section className="card ram-day" aria-label={r.chosen}>
      <h2>{dayMonth(date)}, {t.dates.weekday(date)}</h2>
      {holiday && <p>{r.feastText} {link('oraza-ayt', r.feastName)}.</p>}
      {ready && at && <><dl><div><dt>{r.suhur}</dt><dd>{at.fajr}</dd></div><div><dt>{r.iftarAt}</dt><dd>{at.maghrib}</dd></div></dl><p className="small soft">{sourceText(ready, ready.from(date))}</p><p className="small soft">{r.words}</p></>}
      {times.state === 'no-city' && (picking ? <CityPicker focus onPick={() => setPicking(false)} /> : <><p>{r.noCity}</p><button type="button" className="btn quiet" onClick={() => setPicking(true)}>{t.times.choose}</button></>)}
      {date === month.kadyr && <p className="kadyr">{r.kadyr} {link('noch-kadyr', r.kadyrName)}.</p>}
      {!holiday && today && date <= today && (
        <div className="pair">
          {(['kept', 'missed'] as const).map(k => <button key={k} type="button" className="was" data-was={k} aria-pressed={fasts[date] === k} onClick={() => update(p => markFast(p, date, p.fasts[date] === k ? null : k))}>{r[k]}</button>)}
        </div>
      )}
    </section>
  )
}
function Owed({articles}: {articles: Ref[]}) {
  const [p, update] = useProgress(), n = owed(p)
  return (
    <section className="card owed" aria-labelledby="owed">
      <h2 id="owed">{r.owed}</h2>
      <label><input type="number" inputMode="numeric" min={0} max={9999} value={n} onFocus={e => e.target.select()} onChange={e => update(x => setOwed(x, Number(e.target.value)))} /><span>{r.owedLabel}</span></label>
      <div className="pair">
        <button type="button" className="btn" disabled={!n} onClick={() => update(x => addDebt(x, -1))}>{r.done}</button>
        <button type="button" className="btn quiet" onClick={() => update(x => addDebt(x, 1))}>{r.add}</button>
      </div>
      <p className="small soft">{r.owedText}</p>
      {articles.some(a => a.id === 'vospolnenie-posta') && <Link className="link small" href={articleUrl('vospolnenie-posta')} prefetch={false}>{r.how}</Link>}
    </section>
  )
}
/** Верх страницы: небо с отсчётом и лунами, выбранный день и счёт дней. */
export function RamadanTop({articles}: {articles: Ref[]}) {
  const phone = useToday(), year = Number((phone ? monthFor(phone) : MONTHS.at(-1)!).first.slice(0, 4)), times = useTimes(year), state = fastState(times, phone)
  const [{fasts}] = useProgress(), [picked, setPicked] = useState<string | null>(null), row = useRef<HTMLDivElement>(null)
  useSky(times)
  const today = state?.date ?? null, month = state?.month ?? MONTHS.at(-1)!
  // после ифтара идёт уже следующий день, но выбран сегодняшний: его и отмечают
  const usual = !today || today < month.first ? month.first : today > feast(month) ? month.last : today, chosen = picked && picked >= month.first && picked <= addDays(month.last, 1) ? picked : usual
  const night = today && today >= month.first && today <= month.last ? today : CRESCENT
  return (
    <>
      <SkyBand shared className="top ram">
        <div className="wrap">
          <h1>{r.title}</h1>
          {shown(config.mode).includes('moon') ? <Stage className="tonight" model="moon" label={t.stage.names.moon} hint={false} data={{age: ageAt(night)}} still={<Moon seas date={night} />} /> : <Moon className="tonight" seas date={night} />}
          <Count state={state} times={times} month={month} />
          <Moons month={month} today={today} chosen={chosen} fasts={fasts} onChoose={d => { setPicked(d); show(row.current!.firstElementChild as HTMLElement) }} />
        </div>
      </SkyBand>
      <div className="wrap ram-row" ref={row}><Day key={times.state} date={chosen} month={month} times={times} today={today} articles={articles} /><Owed articles={articles} /></div>
    </>
  )
}
