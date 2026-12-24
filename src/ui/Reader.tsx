'use client'
import {useSearchParams} from 'next/navigation'
import {flushSync} from 'react-dom'
import {memo, useCallback, useLayoutEffect, useMemo, useState, type CSSProperties} from 'react'
import {config} from '@/config'
import type {About, SuraInfo} from '@/content/quran'
import type {Review} from '@/content/schema'
import {t} from '@/i18n/ru'
import {toggleMark, updateProgress, useProgress} from '@/progress/store'
import {blocks, type Ayah, type Block} from '@/quran/blocks'
import {loadSura, suraNow} from '@/quran/load'
import {ayahEnd, mushaf} from '@/quran/mushaf'
import {backTo, parsePlace, placeText} from '@/quran/place'
import {DraftBadge} from './DraftBadge'
import {QuranCredit} from './QuranCredit'
import {Report} from './Report'
import {Solo} from './Solo'
import {SuraLink} from './SuraLink'
import {useWakeLock} from './useWakeLock'

const Bookmark = () => <svg viewBox="0 0 24 24" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.6-6 4.6z" /></svg>

const AyahBlock = memo(function AyahBlock({b, sura, marked, here}: {b: Block; sura: number; marked: boolean; here: boolean}) {
  const name = t.quran.ayahs(b.from, b.to)
  return (
    <article className={here ? 'leaf here' : 'leaf'} id={`a${b.from}`} data-n={b.from} aria-label={name} tabIndex={-1} style={{'--n': b.arabic.join('').length + b.translation.length} as CSSProperties}>
      <p className="arabic" lang="ar" dir="rtl">{b.arabic.map((a, i) => <span key={i}>{mushaf(a)} <span className="end-sign" aria-hidden="true">{ayahEnd(b.from + i)}</span> </span>)}</p>
      <div className="sense">
        <p className="lines">{b.translation.trim()}</p>
        {b.notes && <details><summary>{t.quran.notes}</summary><p className="lines small">{b.notes.trim()}</p></details>}
      </div>
      <button type="button" className="mark" aria-pressed={marked} aria-label={t.quran.mark(name)} onClick={() => updateProgress(p => toggleMark(p, placeText(sura, b.from)))}><Bookmark /></button>
    </article>
  )
})

/**
 * Открывает суру на нужном аяте и следит, какой аят сейчас у верхнего края.
 * Место запоминается, только когда человек сам пролистал дальше.
 */
function useSpot(sura: SuraInfo, here: number | null, on: boolean, keep: boolean) {
  const start = here ?? 1, [at, setAt] = useState({sura, start, n: start})
  useLayoutEffect(() => {
    if (!on) return
    let moved = false, mine = 0, now = start, timer = 0, end = false
    const target = here ? document.getElementById(`a${here}`) : null
    // буквы могут догрузиться позже и сдвинуть текст: пока человек не листает, держим аят на месте
    const hold = () => { if (moved) return; if (target) target.scrollIntoView(); else scrollTo(0, 0); mine = scrollY }
    const scrolled = () => { if (Math.abs(scrollY - mine) > 8) moved = true }
    hold()
    target?.focus({preventScroll: true})

    const save = () => { clearTimeout(timer); timer = 0; updateProgress(p => ({...p, reading: placeText(sura.n, now)})) }
    const flush = () => { if (timer) save() }
    const go = (n: number) => {
      if (n === now) return
      now = n
      setAt({sura, start, n})
      if (moved && keep) { clearTimeout(timer); timer = window.setTimeout(save, 700) }
    }
    const seen = new Set<number>(), first = () => { if (end) go(sura.ayahs); else if (seen.size) go(Math.min(...seen)) }
    const watch = new IntersectionObserver(list => {
      for (const {target, isIntersecting} of list) { const n = Number((target as HTMLElement).dataset.n); if (isIntersecting) seen.add(n); else seen.delete(n) }
      first()
    }, {rootMargin: '-84px 0px -60% 0px'})
    // последние аяты могут не дойти до верхнего края
    const foot = new IntersectionObserver(([e]) => { end = e!.isIntersecting; first() })
    const size = new ResizeObserver(hold), leaves = document.querySelector('.leaves')!
    for (const el of leaves.children) watch.observe(el)
    foot.observe(document.querySelector('.tail')!)
    size.observe(leaves)
    addEventListener('scroll', scrolled, {passive: true})
    addEventListener('pagehide', flush)
    return () => { for (const o of [watch, foot, size]) o.disconnect(); removeEventListener('scroll', scrolled); removeEventListener('pagehide', flush); flush() }
  }, [sura, here, start, on, keep])
  return at.sura === sura && at.start === start ? at.n : start
}

export function Reader({suras, about, basmala, approved, review}: {suras: SuraInfo[]; about: About[]; basmala: string; approved: boolean; review: Review}) {
  const query = useSearchParams(), from = query.get('iz'), back = backTo(from)
  const s = Number(query.get('s') ?? 1), place = parsePlace(placeText(s, Number(query.get('a') ?? 1))) ?? parsePlace(placeText(s, 1)), sura = suras[(place?.s ?? 1) - 1]!
  // в общем переводе аят 29 стоит вместе с 28 и 30: показываем весь кусок
  const asked = place && query.get('a') && place.a <= sura.ayahs ? place.a : null
  const [{marks, reading, ayahSize}, update] = useProgress()
  const [got, setGot] = useState<{s: number; ayahs: Ayah[] | null}>()
  const ayahs = got?.s === sura.n ? got.ayahs : suraNow(sura.n, sura.pack)
  const parts = useMemo(() => (ayahs ? blocks(ayahs) : []), [ayahs])
  const here = asked ? parts.findLast(b => b.from <= asked)?.from ?? null : null
  useWakeLock()

  const load = useCallback(() => {
    let off = false
    loadSura(sura.n, sura.pack).then(ayahs => { if (!off) setGot({s: sura.n, ayahs}) }, () => { if (!off) setGot({s: sura.n, ayahs: null}) })
    return () => { off = true }
  }, [sura])
  useLayoutEffect(() => load(), [load])
  useLayoutEffect(() => { document.title = `${sura.name} · ${config.name}` }, [sura])
  const now = useSpot(sura, here, !!ayahs, !back)

  const size = (n: number) => {
    // текст над этим аятом тоже меняет высоту: возвращаем аят туда, где он был
    const el = document.getElementById(`a${parts.findLast(b => b.from <= now)?.from}`), was = el?.getBoundingClientRect().top ?? 0
    flushSync(() => update(p => ({...p, ayahSize: Math.min(4, Math.max(0, p.ayahSize + n))})))
    if (el) scrollBy(0, el.getBoundingClientRect().top - was)
  }
  const next = suras[sura.n], prev = suras[sura.n - 2]
  // подсказка берётся один раз на суру и не меняется, пока человек листает
  const [was, setWas] = useState({sura, at: parsePlace(reading)}), resume = was.at
  if (was.sura !== sura) setWas({sura, at: parsePlace(reading)})
  return (
    <Solo stage="quran" closeHref={back ?? '/koran/'} closeLabel={back ? t.quran.backTo : t.quran.close} step={now} total={sura.ayahs} label={t.quran.ayahOf(now, sura.ayahs)}
      tools={<div className="sizes" role="group" aria-label={t.size.title}>{([[-1, t.quran.smaller, 'А−'], [1, t.quran.bigger, 'А+']] as const).map(([n, label, text]) => <button key={n} type="button" aria-label={`${text}, ${label.toLowerCase()}`} disabled={ayahSize === (n < 0 ? 0 : 4)} onClick={() => size(n)}>{text}</button>)}</div>}>
      <div className="reader" data-size={ayahSize} key={sura.n}>
        <div className="unwan">
          <p className="arabic title" lang="ar" dir="rtl">سورة {sura.arabic}</p>
          <h1>{sura.name}</h1>
          <p>{sura.means && `${sura.means}. `}{t.quran.facts(sura.ayahs, sura.place)}</p>
        </div>
        <div className="row notes">
          <DraftBadge approved={approved} review={review} />
          {!asked && resume?.s === sura.n && resume.a > 1 && resume.a <= sura.ayahs && <SuraLink className="link" s={sura.n} a={resume.a}>{t.quran.resumeFrom(resume.a)}</SuraLink>}
          <details><summary>{t.quran.how}</summary>{about.map(a => <p key={a.title}><b>{a.title}.</b> {a.text}</p>)}</details>
        </div>
        {ayahs ? (
          <>
            {sura.n !== 1 && sura.n !== 9 && <p className="arabic basmala" lang="ar" dir="rtl">{mushaf(basmala)}</p>}
            <div className="leaves">{parts.map(b => <AyahBlock key={b.from} b={b} sura={sura.n} marked={marks.includes(placeText(sura.n, b.from))} here={b.from === here} />)}</div>
            <nav className="turn" aria-label={t.quran.turn}>
              {next && <SuraLink className="btn" s={next.n}><span className="small">{t.quran.next}</span>{next.name}</SuraLink>}
              {prev && <SuraLink className="btn quiet" s={prev.n}><span className="small">{t.quran.prev}</span>{prev.name}</SuraLink>}
            </nav>
            <div className="tail" />
            <QuranCredit />
            <Report place={`${t.sources.quran}, ${sura.n}:${now}`} />
          </>
        ) : ayahs === null ? (
          <div className="card" role="alert"><p>{t.quran.failed}</p><button type="button" className="btn" onClick={() => { setGot(undefined); load() }}>{t.quran.again}</button></div>
        ) : <p className="soft" role="status">{t.quran.loading}</p>}
      </div>
    </Solo>
  )
}
