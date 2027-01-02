'use client'
import type {MouseEvent} from 'react'
import {BASE, LANG, LANGS, baseOf, type Lang} from '@/i18n/lang'
import {t} from '@/i18n/ru'
import {updateProgress} from '@/progress/store'

/** Другой язык: это другая сборка сайта, поэтому переход обычной ссылкой, на ту же страницу. Выбор запоминается на устройстве. */
export function LangSwitch({plain}: {plain?: boolean}) {
  const go = (lang: Lang) => (e: MouseEvent) => {
    e.preventDefault()
    updateProgress(p => ({...p, lang}))
    location.assign(baseOf(lang) + (location.pathname.slice(BASE.length) || '/') + location.search + location.hash)
  }
  const links = LANGS.map(l => (l === LANG ? <span key={l} aria-current="true">{t.lang[l]}</span> : <a key={l} href={`${baseOf(l)}/`} lang={l} hrefLang={l} onClick={go(l)}>{t.lang[l]}</a>))
  if (plain) return <p className="lang-row track" role="group" aria-label={t.lang.title}>{links}</p>
  return <div className="choice lang" role="group" aria-labelledby="lang"><p className="legend" id="lang">{t.lang.title}</p><div className="track">{links}</div></div>
}
