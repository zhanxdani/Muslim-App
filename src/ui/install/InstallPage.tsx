'use client'
import {useState} from 'react'
import {useAccount} from '@/account/account'
import {config} from '@/config'
import {BASE} from '@/i18n/lang'
import {t} from '@/i18n/ru'
import type {Device} from '@/install/device'
import {install, useInstall} from '@/install/useInstall'
import {useProgress} from '@/progress/store'
import {Choice} from '../Choice'
import Link from 'next/link'
import {SkyBand} from '../scene/Land'
import {Handset, shots} from './Drawings'

const i = t.install, PAGE = '/ustanovka/'
/** Адрес этой же страницы: человек откроет его в другом браузере и продолжит с этого места. */
function Address() {
  const [said, setSaid] = useState<'yes' | 'no' | null>(null)
  const copy = async () => { try { await navigator.clipboard.writeText(location.origin + BASE + PAGE); setSaid('yes') } catch { setSaid('no') } }
  return (
    <>
      <p className="address">{location.host + BASE + PAGE}</p>
      <div className="pair"><button type="button" className="btn" onClick={copy}>{i.copy}</button></div>
      <p className="small" role="status">{said && (said === 'yes' ? i.copied : i.noCopy)}</p>
    </>
  )
}
/** То, что важно именно этому телефону, стоит раньше шагов. */
function First({device: {os, via}, can, done}: {device: Device; can: boolean; done: boolean}) {
  const [p] = useProgress(), account = useAccount(), own = Object.keys(p.done).length + Object.keys(p.tests).length > 0
  return (
    <>
      {done ? <section className="card good" role="status"><h2>{i.done.title}</h2><p>{i.done.text}</p></section>
        : can && <section className="card good"><h2>{i.now.title}</h2><p>{i.now.text}</p><div className="pair"><button type="button" className="btn" onClick={() => void install()}>{i.now.button}</button></div></section>}
      {via === 'inside' && os !== 'desktop' && <section className="card warn"><h2>{i.inside.title}</h2><p>{i.inside.text[os]}</p><Address /></section>}
      {os === 'desktop' && <section className="card"><h2>{i.phone}</h2><Address /></section>}
      {os === 'ios' && own && (
        <section className="card"><h2>{i.keep.title}</h2><p>{account ? i.keep.kept(account.name) : i.keep.text}</p>
          {!account && <div className="pair"><Link href="/akkaunt/" className="btn">{i.keep.account}</Link><Link href="/profil/#transfer" className="btn quiet">{i.keep.file}</Link></div>}
        </section>
      )}
    </>
  )
}
export function InstallPage() {
  const now = useInstall(), [pick, setPick] = useState<Device['os'] | null>(null), os = pick ?? now?.device.os ?? 'ios', wait = now ? 'no' : 'yes'
  const own = now?.device.os === os ? now.device.via : null, pictures = shots(now ? location.host : '')[os]
  const hint = own === 'yandex' ? i.via.yandex : own === 'other' && os !== 'desktop' ? i.via[os] : null
  return (
    <>
      <SkyBand shared className="top setup"><div className="wrap"><div><h1>{i.title}</h1><p>{i.text}</p><ul>{i.gains.map(x => <li key={x}>{x}</li>)}</ul></div><Handset /></div></SkyBand>
      <div className="wrap setup-row" data-wait={wait}>
        {now?.app ? <section className="card good"><h2>{i.app.title}</h2><p>{i.app.text}</p><div className="pair"><Link href="/" className="btn">{i.app.home}</Link></div></section> : (
          <>
            <div>{now && <First {...now} />}</div>
            <section className="card" aria-labelledby="how">
              <h2 id="how">{now?.can ? i.byHand : i.how}</h2>
              <Choice name="os" legend={i.device} value={os} options={[['ios', i.ios], ['android', i.android], ['desktop', i.desktop]]} onChange={setPick} />
              {hint && <p className="note">{hint}</p>}
              <ol className="tap-steps">{i.steps[os].map(([title, text], n) => <li key={os + n}><div><h3>{title}</h3><p>{text}</p></div>{pictures[n]}</li>)}</ol>
              {os === 'ios' && config.mode === 'preview' && <p className="note">{i.again}</p>}
            </section>
            <section className="card help" aria-labelledby="help"><h2 id="help">{i.help}</h2><div className="cans">{i.asks[os].map(([ask, text]) => <details key={os + ask}><summary><b>{ask}</b></summary><p>{text}</p></details>)}</div></section>
          </>
        )}
      </div>
    </>
  )
}
