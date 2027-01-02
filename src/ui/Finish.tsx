'use client'
import type {ReactNode} from 'react'
import {t} from '@/i18n/ru'
import {freshAwards} from '@/progress/awards'
import {levelOf, useProgress, type Progress} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {AccountHint} from './AccountCard'
import Link from 'next/link'
import {lessonsHome} from './from'
import {Medals} from './Medal'
import {Count} from './Count'
import {Cub} from './Cub'
import {SkyBand} from './scene/Land'
import {Sparks} from './scene/Sparks'
import {GoalBar, LevelBar, WeekRow} from './Tally'

/** Итоги урока, проверки или повторения. was: прогресс до них. */
export function Finish({title, text, was, cub, action = t.lesson.finish, more, children}: {title: string; text?: ReactNode; was: Progress; cub?: string; action?: string; more?: ReactNode; children?: ReactNode}) {
  const [p] = useProgress(), today = useToday()
  const gain = p.xp - was.xp, level = levelOf(p.xp).n, fresh = freshAwards(was, p)
  return (
    <section className="card finish">
      <SkyBand land="land" className="cheer">{cub && <Cub svg={cub} label={t.home.cub} />}<Sparks /></SkyBand>
      <h2 ref={el => { if (el && !el.dataset.met) { el.dataset.met = ''; el.focus() } }} tabIndex={-1}>{title}</h2>
      {text}
      <div className="gain playful-only">
        {gain > 0 && <p className="won"><b className="xp"><Count to={gain} text={t.lesson.xp} /></b>{level > levelOf(was.xp).n && <b className="up">{t.progress.levelUp(level)}</b>}</p>}
        <LevelBar xp={p.xp} was={gain > 0 ? was.xp : undefined} />
        <GoalBar p={p} today={today} was={was} />
        <WeekRow days={p.days} today={today} fresh={!!today && !was.days.includes(today)} />
        {fresh.length > 0 && <section className="fresh"><h3>{fresh.length > 1 ? t.awards.many : t.awards.one}</h3><Medals ids={fresh} has={fresh} /></section>}
      </div>
      <div className="pager sticky">{more}<Link href={lessonsHome()} className="btn">{action}</Link></div>
      {Object.keys(was.done).length === 0 && Object.keys(p.done).length === 1 && <AccountHint />}
      {children}
    </section>
  )
}
