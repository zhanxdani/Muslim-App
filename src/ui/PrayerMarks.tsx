'use client'
import {config} from '@/config'
import {t} from '@/i18n/ru'
import {togglePrayer, useProgress} from '@/progress/store'
import {addDays} from '@/progress/streak'
import {useToday} from '@/progress/useToday'

const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const

/** Отметки видит только сам человек, за пропуск ничего не отнимается. */
export function PrayerMarks({xp = config.prayerXp}: {xp?: boolean}) {
  const [{prayers}, update] = useProgress(), today = useToday()
  return (
    <section className="card" aria-labelledby="marks">
      <h2 id="marks">{t.marks.title}</h2>
      <p className="small soft">{t.marks.text}{xp && <> <span>{t.marks.xp}</span></>}</p>
      {today && ([[today, t.marks.today], [addDays(today, -1), t.marks.yesterday]] as const).map(([date, label]) => (
        <fieldset key={date} className="choice marks">
          <legend>{label}</legend>
          <div>{FIVE.map(id => <label key={id}><input type="checkbox" checked={prayers[date]?.includes(id) ?? false} onChange={() => update(p => togglePrayer(p, date, id, xp))} /><span>{t.prayers[id]}</span></label>)}</div>
        </fieldset>
      ))}
    </section>
  )
}
