'use client'
import {config} from '@/config'
import {t} from '@/i18n/ru'
import {togglePrayer, useProgress, useWait} from '@/progress/store'
import {zoneOf} from '@/times/zone'
import {FIVE, windowsOf, type Window} from '@/today/plan'
import Link from 'next/link'
import {SkyBand} from './scene/Land'
import {PRAYER_SKY} from './scene/sky'
import {sourceText} from './Times'
import type {Times} from './useTimes'

/** Пять намазов дня пятью окнами, в каждом небо своего часа. Нажали на наступившее: в окне загорается свет. Незажжённое окно ничем не хуже: ни счёта, ни упрёка здесь нет. */
export function DayWindows({times, today}: {times: Times; today: string | null}) {
  const [{prayers}, update] = useProgress(), wait = useWait(), d = t.today
  const now = times.state === 'ready' ? times : null, date = now ? now.today.date : times.state === 'no-city' ? today : null
  const list: Window[] = now ? windowsOf(now.today, now.now, zoneOf(now.city), now.next) : FIVE.map(id => ({id, state: date ? 'came' : 'later'}))
  const on = (date && prayers[date]) || []
  return (
    <section className="five" data-wait={wait}>
      {times.state !== 'no-city' && <p className="five-next playful-only">{now && d.next(t.prayers[now.next.id], t.times.left(now.next.inMinutes))}</p>}
      <fieldset>
        <legend className="sr">{d.windows}</legend>
        {list.map(({id, state}) => (
          <label key={id} data-state={state}>
            <input type="checkbox" checked={on.includes(id)} disabled={state !== 'came'} onChange={() => date && update(p => togglePrayer(p, date, id, config.prayerXp))} />
            <span className="window" aria-hidden="true"><SkyBand sky={PRAYER_SKY[id]} /><svg className="lit" viewBox="0 0 24 24"><path d="M5.500 12.500l4.500 4.500 8.500-9.500" /></svg></span>
            <b>{t.prayers[id]}</b><span className="at">{now?.today[id]}</span>{state === 'next' && <span className="sr">, {d.soon}</span>}
          </label>
        ))}
      </fieldset>
      {Object.keys(prayers).length === 0 && <p className="small">{d.hint}</p>}
      {times.state === 'no-city' && <div className="five-end"><Link href="/vremya/">{t.times.choose}</Link></div>}
      {now && <div className="five-end"><p>{d.sunrise(now.today.sunrise)}</p><Link href="/vremya/">{t.times.title}</Link><p className="small">{sourceText(now)}</p></div>}
    </section>
  )
}
