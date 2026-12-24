'use client'
import {useEffect, useId, useLayoutEffect, useRef, useState} from 'react'
import {t} from '@/i18n/ru'
import {FIRST, useProgress, useWait} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {around} from '@/zakat/year'
import {Moon} from '../Moon'

const z = t.zakat
/** Мой день закята: когда набрался нисаб и когда пройдёт лунный год. */
export function Day({text}: {text: string}) {
  const [p, save] = useProgress(), wait = useWait(), today = useToday(), id = useId(), box = useRef<HTMLInputElement>(null), head = useRef<HTMLHeadingElement>(null), early = useRef('')
  /** typed: что сейчас в поле, пока его правят. part: дата набрана не до конца или такой не бывает. left: человек ушёл из поля. */
  const [typed, setTyped] = useState<string | null>(null), [part, setPart] = useState(false), [left, setLeft] = useState(false)
  const fits = (d: string) => d >= FIRST && !!today && d <= today
  function pick(d: string, bad = false) {
    setTyped(d); setPart(bad); setLeft(false)
    // недописанную дату браузер отдаёт пустой: сохранённую она не стирает
    if (d ? fits(d) : !bad) save(was => ({...was, zakat: d || null}))
  }
  // дату успели выбрать раньше, чем страница проснулась
  useLayoutEffect(() => { early.current = box.current!.value; if (early.current) setTyped(early.current) }, [])
  useEffect(() => { if (today && early.current) { pick(early.current); early.current = '' } }, [today]) // eslint-disable-line react-hooks/exhaustive-deps
  function clear() {
    pick('')
    setTyped(null)
    box.current!.value = '' // недописанные части даты сами не уходят
    head.current!.focus({preventScroll: true})
  }
  const day = p.zakat, year = day && today ? around(day, today) : null
  // пока год печатают, он выглядит как 0002: ждём, когда допишут или уйдут из поля
  const odd = part ? left : !!typed && !!today && !fits(typed) && (left || typed >= '1000')
  return (
    <section className="zak-day" data-sky="isha" id="when" aria-labelledby="when-h">
      <div>
        <h2 id="when-h" ref={head} tabIndex={-1}>{z.when}</h2>
        <p>{text}</p>
        <div className="zak-date">
          <label htmlFor={id}>{z.since}</label>
          <input id={id} ref={box} type="date" autoComplete="off" min={FIRST} max={today ?? undefined} value={typed ?? day ?? ''} onChange={e => pick(e.target.value, e.target.validity.badInput)} onBlur={() => setLeft(true)} />
          {odd && <p role="alert">{!part && typed! > today! ? z.future : z.odd}</p>}
          <p className="small">{z.forgot}</p>
        </div>
        <div role="status" data-wait={wait} className="zak-next">
          {year && <>
            <p>{z.your}</p>
            <p className="zak-num">{z.date(year.next)}</p>
            <p><b>{year.days ? z.in(year.days) : `${z.today}.`}</b>{year.last && ` ${z.last(z.date(year.last))}`}</p>
            <p className="small">{z.moon}</p>
          </>}
        </div>
        {day && <button type="button" className="btn quiet" onClick={clear}>{z.clear}</button>}
      </div>
      {today && <Moon date={year?.next ?? today} seas className="zak-moon" />}
    </section>
  )
}
