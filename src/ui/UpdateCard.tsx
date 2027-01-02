'use client'
import {useState} from 'react'
import {t} from '@/i18n/ru'
import {useReady} from '@/progress/store'
import {localDay} from '@/progress/streak'
import {BUILD, newer, onSite} from './Updates'

const u = t.update
/** Какая версия на экране, и кнопка для того, кто не хочет ждать. */
export function UpdateCard() {
  const ready = useReady(), [said, setSaid] = useState('')
  const at = new Date(parseInt(BUILD, 36)), known = ready && !Number.isNaN(+at)
  const check = async () => {
    setSaid(u.busy)
    try {
      const build = await onSite()
      // доступ закончился: на обновлённой странице откроется вход
      if (build === null || newer(build)) return location.reload()
      setSaid(u.same)
    } catch { setSaid(u.none) }
  }
  return (
    <section className="card" aria-labelledby="update">
      <h2 id="update">{u.title}</h2>
      <p>{u.text}</p>
      <p className="small soft">{known ? u.now(t.dates.dayMonth(localDay(at)), `${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`) : '\u00a0'}</p>
      <div className="pair"><button type="button" className="btn quiet" onClick={check}>{u.button}</button></div>
      <p role="status" className="small">{said}</p>
    </section>
  )
}
