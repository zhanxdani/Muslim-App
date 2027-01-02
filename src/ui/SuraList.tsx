'use client'
import {useDeferredValue, useId} from 'react'
import type {About, SuraInfo} from '@/content/quran'
import type {Review} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress, useWait} from '@/progress/store'
import {parsePlace} from '@/quran/place'
import {findSura} from '@/quran/search'
import {DraftBadge} from './DraftBadge'
import {LearnDoor} from './learn/LearnDoor'
import {QuranCredit} from './QuranCredit'
import {SuraLink} from './SuraLink'
import {useAsked} from './useAsked'

/** Место, которое есть в Коране: в сохранённом файле мог оказаться аят, которого в суре нет. */
const known = (text: string | null, suras: SuraInfo[]) => { const p = parsePlace(text), sura = p && suras[p.s - 1]; return p && sura && p.a <= sura.ayahs ? {...p, sura} : null }

function Continue({suras}: {suras: SuraInfo[]}) {
  const [{reading}] = useProgress(), wait = useWait(), at = known(reading, suras), sura = at?.sura ?? suras[0]!
  return (
    <section className="unwan go-on" data-wait={wait}>
      <div className="names">
        <div>
          <h2>{sura.name}</h2>
          <p>{at ? t.quran.ayahOf(at.a, sura.ayahs) : t.quran.facts(sura.ayahs, sura.place)}</p>
        </div>
        <p className="arabic title" lang="ar" dir="rtl" aria-hidden="true">{sura.arabic}</p>
      </div>
      <SuraLink className="btn" s={sura.n} a={at?.a}>{at ? t.quran.resume : t.quran.begin}</SuraLink>
    </section>
  )
}
function Marks({suras}: {suras: SuraInfo[]}) {
  const [{marks}] = useProgress(), list = marks.flatMap(m => known(m, suras) ?? [])
  return (
    <section className="card saved" data-wait={useWait()}>
      <h2>{t.quran.marks}</h2>
      {list.length ? <ul className="often">{list.map(m => <li key={`${m.s}:${m.a}`}><SuraLink s={m.s} a={m.a}>{m.sura.name}, {m.a}</SuraLink></li>)}</ul> : <p className="soft">{t.quran.noMarks}</p>}
    </section>
  )
}
export function SuraList({suras, about, approved, review, learn = false}: {suras: SuraInfo[]; about: About[]; approved: boolean; review: Review; learn?: boolean}) {
  const {q, ask, box} = useAsked(false), id = useId(), {list, ayah} = findSura(useDeferredValue(q), suras)
  return (
    <div className="wrap quran">
      <Continue suras={suras} />
      <Marks suras={suras} />
      {learn && <LearnDoor />}
      <div className="find">
        <label htmlFor={id}>{t.quran.find}</label>
        <input id={id} type="search" autoComplete="off" enterKeyHint="search" placeholder={t.quran.example} value={q} onChange={e => ask(e.target.value)} ref={box} />
        <p className="small soft" role="status">{!q.trim() ? '' : list.length ? t.quran.found(list.length) : t.quran.none}</p>
      </div>
      <ol className="suras" aria-label={t.quran.all}>
        {list.map(s => (
          <li key={s.n} value={s.n}>
            <SuraLink s={s.n} a={ayah?.a}>
              <span className="rosette" aria-hidden="true">{s.n}</span>
              <span><b>{s.name}</b><span className="soft small">{s.means}</span></span>
              <span className="end"><span className="arabic" lang="ar" dir="rtl">{s.arabic}</span><span className="soft small">{ayah ? t.quran.ayah(ayah.a) : t.quran.facts(s.ayahs, s.place)}</span></span>
            </SuraLink>
          </li>
        ))}
      </ol>
      <section className="about">
        <DraftBadge approved={approved} review={review} />
        {about.map(a => <div key={a.title}><h3>{a.title}</h3><p>{a.text}</p></div>)}
        <QuranCredit />
      </section>
    </div>
  )
}
