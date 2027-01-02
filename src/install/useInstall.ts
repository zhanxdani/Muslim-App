'use client'
import {useSyncExternalStore} from 'react'
import {deviceOf, type Device} from './device'

/** Предложение браузера поставить сайт. Такое умеют только Chrome и похожие на него. */
type Offer = Event & {prompt: () => Promise<unknown>; userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>}
declare global { interface Window { putInstall?: Offer | 'done' } }
export type Install = {device: Device; /** открыто со значка */ app: boolean; /** можно поставить одной кнопкой */ can: boolean; done: boolean}

// Telegram не называет себя в имени браузера, но оставляет на странице свои метки
const TELEGRAM = ['TelegramWebviewProxy', 'TelegramWebviewProxyProto', 'TelegramWebview']
let now: Install | null = null
function read(): Install {
  const offer = window.putInstall, can = !!offer && offer !== 'done', done = offer === 'done', app = 'app' in document.documentElement.dataset
  if (!now || now.can !== can || now.done !== done || now.app !== app) {
    now = {device: now?.device ?? deviceOf({ua: navigator.userAgent, touch: navigator.maxTouchPoints, telegram: TELEGRAM.some(x => x in window)}), app, can, done}
  }
  return now
}
const watch = (f: () => void) => { addEventListener('put-install', f); return () => removeEventListener('put-install', f) }
/** null, пока страница собрана заранее. */
export const useInstall = () => useSyncExternalStore(watch, read, () => null)

/** Показывает окно установки. Предложение одноразовое: после отказа браузер пришлёт новое, когда сочтёт нужным. */
export async function install(): Promise<boolean> {
  const offer = window.putInstall
  if (!offer || offer === 'done') return false
  try {
    await offer.prompt()
    const yes = (await offer.userChoice).outcome === 'accepted'
    if (window.putInstall === offer) { window.putInstall = yes ? 'done' : undefined; dispatchEvent(new Event('put-install')) }
    return yes
  } catch { return false }
}
