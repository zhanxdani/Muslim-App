'use client'
import {useLayoutEffect, useState} from 'react'
import {t} from '@/i18n/ru'
import {offer} from '@/install/device'
import {install, useInstall} from '@/install/useInstall'
import {useProgress, useReady} from '@/progress/store'
import {cityWasAsked} from '../CityAsk'
import Link from 'next/link'
import {Mini} from './Drawings'

const i = t.install, ASKED = 'put.install-asked'
const wasAsked = () => { try { return localStorage.getItem(ASKED) !== null } catch { return true } }
const answered = () => { try { localStorage.setItem(ASKED, '1') } catch { /* спросим ещё раз в другой раз */ } }
const Go = () => <svg className="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>

/** На главной один раз, после первого урока: сайт можно поставить на телефон. Дальше вход остаётся в профиле. */
export function InstallStrip() {
  const ready = useReady(), now = useInstall(), [p] = useProgress(), [show, setShow] = useState<'ask' | 'done' | null>(null), seen = now !== null
  // решаем один раз за посещение: карточка не выскакивает сразу после ответа про город
  useLayoutEffect(() => {
    if (ready && now && offer({device: now.device, app: now.app, asked: wasAsked(), busy: p.cityId === null && !cityWasAsked(), begun: Object.keys(p.done).length > 0})) setShow('ask')
  }, [ready, seen]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!now || now.app || !show) return null
  if (show === 'done' || now.done) return <section className="dua-strip city-ask" role="status"><Mini /><div><h2>{i.done.title}</h2><p>{i.done.text}</p></div></section>
  return (
    <section className="dua-strip city-ask" aria-labelledby="install-ask">
      <Mini />
      <div>
        <h2 id="install-ask">{i.strip.title}</h2><p>{i.strip.text}</p>
        <div className="picks">
          {now.can ? <button type="button" className="btn quiet" onClick={async () => { if (await install()) { answered(); setShow('done') } }}>{i.now.button}</button> : <Link href="/ustanovka/" className="btn quiet" onClick={answered}>{i.how}</Link>}
          <button type="button" className="link" onClick={() => { answered(); setShow(null) }}>{i.strip.later}</button>
        </div>
      </div>
    </section>
  )
}
/** В профиле всегда, пока сайт открыт в браузере. */
export function InstallCard() {
  const now = useInstall()
  return now?.app ? null : <Link href="/ustanovka/" className="card install-link"><Mini /><span><b>{i.title}</b><span>{i.strip.text}</span></span><Go /></Link>
}
