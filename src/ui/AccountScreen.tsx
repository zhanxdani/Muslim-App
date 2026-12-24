'use client'
import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react'
import {changePassword, createAccount, removeAccount, signIn, signOut, sync, useAccount, type Result} from '@/account/account'
import {nameError, passwordError} from '@/account/rules'
import {t} from '@/i18n/ru'
import {useProgress, useReady, type Progress} from '@/progress/store'
import {AccountState} from './AccountCard'
import {Choice} from './Choice'
import Link from './Go'
import {Picture} from './Pose'
import {SkyBand} from './scene/Land'
import {Sparks} from './scene/Sparks'
import {Solo} from './Solo'

type Mode = 'create' | 'enter'
type Wrong = {field?: 'name' | 'password'; text: string} | null
const said = (r: Exclude<Result, 'ok'>): Wrong => ({text: t.account.failed[r], field: r === 'taken' ? 'name' : r === 'denied' ? 'password' : undefined})
/** На устройстве есть что-то своё, о чём стоит спросить перед входом. */
const own = (p: Progress) => Object.keys({...p.done, ...p.tests, ...p.at, ...p.prayers, ...p.fasts}).length + p.marks.length + Math.abs(p.debt) > 0

function Password({label, hint, value, fresh, wrong, onChange}: {label: string; hint?: string; value: string; fresh: boolean; wrong: boolean; onChange: (v: string) => void}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="field">
      <label htmlFor="password">{label}</label>
      <div className="with">
        <input id="password" type={open ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={fresh ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} aria-invalid={wrong || undefined} aria-describedby={hint ? 'password-hint' : undefined} />
        <button type="button" onClick={() => setOpen(!open)} aria-label={open ? t.account.hide : t.account.show}>{open ? t.account.hideShort : t.account.showShort}</button>
      </div>
      {hint && <p className="small soft" id="password-hint">{hint}</p>}
    </div>
  )
}
/** Ошибка: текст читается вслух, а палец сразу попадает в нужное поле. */
function useWrong() {
  const [wrong, setWrong] = useState<Wrong>(null)
  const show = (x: Wrong) => { setWrong(x); if (x?.field) document.getElementById(x.field)?.focus() }
  return [wrong, show] as const
}

function Door({mode, setMode, onDone, was}: {mode: Mode; setMode: (m: Mode) => void; onDone: (m: Mode) => void; was?: string}) {
  const [p] = useProgress(), [name, setName] = useState(was ?? ''), [password, setPassword] = useState(''), [add, setAdd] = useState<'add' | 'swap'>('add')
  const [busy, setBusy] = useState(false), [wrong, show] = useWrong(), fresh = mode === 'create', ask = !fresh && !was && own(p), [sure, setSure] = useState(false)
  // аккаунт могли удалить с другого устройства: без выхода здесь нельзя было бы ни войти, ни создать новый
  const out = async (anyway: boolean) => { if (busy) return; setBusy(true); const r = await signOut(anyway); setBusy(false); if (r !== 'ok') setSure(true) }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const n = nameError(name), bad = fresh ? passwordError(password, name) : password ? null : 'empty'
    if (n) return show({field: 'name', text: t.account.nameWrong[n]})
    if (bad) return show({field: 'password', text: t.account.passwordWrong[bad]})
    show(null)
    setBusy(true)
    const r = await (fresh ? createAccount(name, password) : signIn(name, password, add === 'add'))
    setBusy(false)
    if (r === 'ok') onDone(mode)
    else show(said(r))
  }
  return (
    <>
      <h1>{fresh ? t.account.newTitle : t.account.enterTitle}</h1>
      <p>{was ? t.account.state.denied : fresh ? t.account.newText : t.account.enterText}</p>
      {!was && <Choice name="mode" legend={<span className="sr">{t.account.mode}</span>} value={mode} options={[['create', t.account.create], ['enter', t.account.enter]]} onChange={m => { setMode(m); show(null) }} />}
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="name">{t.account.name}</label>
          <input id="name" value={name} onChange={e => setName(e.target.value)} autoComplete="username" autoCapitalize="words" autoCorrect="off" spellCheck={false} maxLength={60} aria-invalid={wrong?.field === 'name' || undefined} aria-describedby={fresh ? 'name-hint' : undefined} />
          {fresh && <p className="small soft" id="name-hint">{t.account.nameHint}</p>}
        </div>
        <Password label={t.account.password} hint={fresh ? t.account.passwordHint : undefined} value={password} fresh={fresh} wrong={wrong?.field === 'password'} onChange={setPassword} />
        {fresh && <p className="note">{t.account.keep}</p>}
        {ask && <Choice name="add" legend={t.account.own(Object.keys(p.done).length)} value={add} options={[['add', t.account.add], ['swap', t.account.swap]]} onChange={setAdd} />}
        {wrong && <p role="alert" className="wrong">{wrong.text}</p>}
        <button className="btn wide" aria-disabled={busy || undefined}>{busy ? t.account.wait : fresh ? t.account.createButton : t.account.enterButton}</button>
      </form>
      {was && (sure ? (
        <div role="alertdialog" aria-labelledby="ask" className="note">
          <p id="ask">{t.account.outAsk}</p>
          <div className="pair"><button type="button" className="btn danger" onClick={() => void out(true)}>{t.account.outAnyway}</button><button type="button" className="btn quiet" onClick={() => setSure(false)} autoFocus>{t.account.no}</button></div>
        </div>
      ) : <button type="button" className="btn quiet" onClick={() => void out(false)}>{t.account.out}</button>)}
    </>
  )
}

function Room({name, onOut}: {name: string; onOut: () => void}) {
  const account = useAccount(), [part, setPart] = useState<'password' | 'out' | 'remove' | null>(null)
  const [password, setPassword] = useState(''), [busy, setBusy] = useState(false), [wrong, show] = useWrong(), [note, setNote] = useState('')
  const run = async (f: () => Promise<Result>, then: () => void) => { if (busy) return; setBusy(true); show(null); setNote(''); const r = await f(); setBusy(false); if (r === 'ok') then(); else show(said(r)) }
  const renew = (e: FormEvent) => {
    e.preventDefault()
    const bad = passwordError(password, name)
    if (bad) return show({field: 'password', text: t.account.passwordWrong[bad]})
    void run(() => changePassword(password), () => { setPart(null); setPassword(''); setNote(t.account.renewed) })
  }
  const ask = (text: string, yes: string, act: () => void) => (
    <div role="alertdialog" aria-labelledby="ask" className="note">
      <p id="ask">{text}</p>
      <div className="pair"><button type="button" className="btn danger" onClick={act}>{busy ? t.account.wait : yes}</button><button type="button" className="btn quiet" onClick={() => setPart(null)} autoFocus>{t.account.no}</button></div>
    </div>
  )
  return (
    <>
      <h1>{name}</h1>
      <AccountState />
      {account?.state === 'waiting' && <button type="button" className="btn quiet" onClick={() => void sync()}>{t.account.saveNow}</button>}
      <p role="status" className="soft">{note}</p>
      {part === 'password' ? (
        <form onSubmit={renew} noValidate>
          <input type="text" autoComplete="username" value={name} readOnly hidden />
          <Password label={t.account.newPassword} hint={t.account.passwordHint} value={password} fresh wrong={wrong?.field === 'password'} onChange={setPassword} />
          <p className="note">{t.account.keep}</p>
          <div className="pair"><button className="btn">{busy ? t.account.wait : t.account.renew}</button><button type="button" className="btn quiet" onClick={() => { setPart(null); show(null) }}>{t.account.no}</button></div>
        </form>
      ) : part === 'out' ? ask(t.account.outAsk, t.account.outAnyway, () => void run(() => signOut(true), onOut))
        : part === 'remove' ? ask(t.account.removeAsk, t.account.removeYes, () => void run(removeAccount, onOut)) : (
          <div className="doors">
            <button type="button" className="btn quiet" onClick={() => { setNote(''); setPart('password') }}>{t.account.change}</button>
            <button type="button" className="btn quiet" onClick={async () => { if (busy) return; setBusy(true); const r = await signOut(); setBusy(false); if (r === 'ok') onOut(); else setPart('out') }}>{busy ? t.account.wait : t.account.out}</button>
            <button type="button" className="link danger" onClick={() => setPart('remove')}>{t.account.remove}</button>
          </div>
        )}
      {wrong && <p role="alert" className="wrong">{wrong.text}</p>}
    </>
  )
}

/** Аккаунт: создать, войти, управлять. Без почты и телефона. */
export function AccountScreen({cub}: {cub?: string}) {
  const ready = useReady(), account = useAccount(), [mode, setMode] = useState<Mode>('create'), [done, setDone] = useState<Mode | null>(null), head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (location.hash === '#voyti') setMode('enter') }, [])
  useEffect(() => { if (done) head.current?.focus() }, [done])
  const card = (body: ReactNode) => (
    <section className="card finish account">
      <SkyBand land="land" className="cheer">{cub && <div className="playful-only cub"><Picture svg={cub} label={t.home.cub} /></div>}{done && <Sparks />}</SkyBand>
      {body}
    </section>
  )
  return (
    <Solo closeHref="/profil/" closeLabel={t.account.close}>
      {!ready ? <h1 className="sr">{t.account.title}</h1>
        : account && done ? card(<><h1 ref={head} tabIndex={-1}>{done === 'create' ? t.account.made : t.account.entered}</h1><p>{t.account.madeText(account.name)}</p><Link href="/" className="btn wide">{t.account.lessons}</Link></>)
          : account?.state === 'denied' ? card(<Door mode="enter" setMode={setMode} onDone={setDone} was={account.name} />)
            : account ? card(<Room name={account.name} onOut={() => { setDone(null); setMode('create') }} />)
              : card(<Door mode={mode} setMode={setMode} onDone={setDone} />)}
      {ready && !account && <p className="small soft stored">{t.account.stored}</p>}
    </Solo>
  )
}
