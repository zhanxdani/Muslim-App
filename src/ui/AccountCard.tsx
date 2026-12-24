'use client'
import {unsaved, useAccount} from '@/account/account'
import {t} from '@/i18n/ru'
import {useProgress, useReady} from '@/progress/store'
import Link from './Go'

/** Одна строка о том, сохранён ли прогресс. */
export function AccountState() {
  const account = useAccount()
  useProgress() // отметка намаза уходит в аккаунт не сразу, и пока она не дошла, «Сохранено» не пишем
  const state = account?.state === 'saved' && unsaved() === 'all' ? 'saving' : account?.state
  return state && <p className="kept" data-state={state}>{t.account.state[state]}</p>
}
/** Карточка в профиле. */
export function AccountCard() {
  const account = useAccount(), ready = useReady()
  if (!ready) return <section className="card holder" aria-hidden="true" style={{minHeight: 96}} />
  return account ? (
    <section className="card holder" data-in="" aria-labelledby="account"><div><h2 id="account">{account.name}</h2><AccountState /></div><Link href="/akkaunt/" className="btn quiet">{t.account.title}</Link></section>
  ) : (
    <section className="card holder" aria-labelledby="account"><h2 id="account">{t.account.card}</h2><p>{t.account.newText}</p><div className="pair"><Link href="/akkaunt/" className="btn">{t.account.createButton}</Link><Link href="/akkaunt/#voyti" className="btn quiet">{t.account.enterButton}</Link></div></section>
  )
}
/** Приглашение после первого урока. Один раз: дальше аккаунт ждёт в профиле. */
export function AccountHint() {
  return useAccount() ? null : <div className="note invite"><p>{t.account.invite}</p><Link href="/akkaunt/" className="btn quiet">{t.account.createButton}</Link></div>
}
