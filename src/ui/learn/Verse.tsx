import {Fragment} from 'react'
import {LANG} from '@/i18n/lang'
import {t} from '@/i18n/ru'
import {ayahEnd, mushaf} from '@/quran/mushaf'

/** Аят словами: words русскими буквами, по записи на каждое арабское слово. «‿» соединяет слова без дефиса. */
export type Words = {arabic: string; words: string[]}
const shown = (w: string) => (w.endsWith('‿') ? w.slice(0, -1) : w), gap = (w: string) => (/[-‿]$/.test(w) ? '' : ' ')

/**
 * Аят, в котором часть слов закрыта плитками. Слова остаются на своих местах, меняется только то, видно ли их.
 * n: номер аята, у слов намаза его нет. veil: какие закрыты, open: какие из них уже открыли, tap: нажали на плитку.
 */
export function Verse({n, v, veil = [], open = [], tap}: {n?: number; v: Words; veil?: number[]; open?: number[]; tap?: (i: number) => void}) {
  const list = v.arabic.split(' ')
  return (
    <div className="verse">
      <p className="arabic" lang="ar" dir="rtl">
        {list.map((w, i) => {
          const end = i === list.length - 1, tail = end && n && <>{'\u00a0'}<span className="end-sign" aria-hidden="true">{ayahEnd(n)}</span></>
          if (!veil.includes(i)) return end ? <span key={i} className="last">{mushaf(w)}{tail}</span> : <Fragment key={i}>{mushaf(w)} </Fragment>
          const seen = open.includes(i)
          const tile = <button type="button" className="veil" data-open={seen || undefined} aria-pressed={seen} aria-label={seen ? undefined : t.learn.hidden(i + 1)} lang={seen ? 'ar' : LANG} onClick={() => tap?.(i)}><span aria-hidden={!seen || undefined}>{mushaf(w)}</span></button>
          return end ? <span key={i} className="last">{tile}{tail}</span> : <Fragment key={i}>{tile} </Fragment>
        })}
      </p>
      {/* для клавиатуры и чтения вслух хватает арабской строки: русские буквы открываются вместе с ней */}
      <p className="lines"><b>{v.words.map((w, i) => <Fragment key={i}>{veil.includes(i) ? <span className="veil" data-open={open.includes(i) || undefined} onClick={() => tap?.(i)}><span aria-hidden={!open.includes(i) || undefined}>{shown(w)}</span></span> : shown(w)}{gap(w)}</Fragment>)}</b></p>
    </div>
  )
}
