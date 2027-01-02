'use client'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect} from 'react'
import type {DuaGroup, Group} from '@/content/schema'
import type {Stage} from '@/content/stages'
import {t} from '@/i18n/ru'
import {useProgress, useReady, useWait} from '@/progress/store'
import {useToday} from '@/progress/useToday'
import {cityName} from '@/times/cities'
import {articleOfDay, planOf, type Due} from '@/today/plan'
import {articleUrl} from '@/wiki/links'
import {CityAsk} from './CityAsk'
import {Cub} from './Cub'
import {DayWindows} from './DayWindows'
import {DuaStrip} from './DuaStrip'
import {useLessonsFrom} from './from'
import {InstallStrip} from './install/InstallStrip'
import {DueStrip, Go} from './learn/LearnDoor'
import {RamadanStrip} from './RamadanStrip'
import {Hills, Land, SkyBand} from './scene/Land'
import {Still} from './scene/Shelves'
import {useSky} from './scene/useSky'
import {GoalBar, Stats} from './Tally'
import {useTimes, type Times} from './useTimes'
import {ZakatStrip} from './zakat/ZakatStrip'

export type LessonLink = {id: string; stage: Stage; title: string; minutes: number; steps: number}
export type ArticleLink = {id: string; group: Group; title: string; lead: string}

/** Кто ещё не отвечал на вопросы первого запуска, начинает с них. */
export function useWelcome() {
  const [{met}] = useProgress(), ready = useReady(), router = useRouter()
  useEffect(() => { if (ready && !met) router.replace('/start/') }, [ready, met, router])
}
/** Весь день на одном экране: намазы, урок и то, что пора повторить. Сделанное уходит, поэтому у дня есть конец. */
export function Today({lessons, suras, words, duas, articles, zakat, cub}: {lessons: LessonLink[]; suras: Due[]; words: Due[]; duas: DuaGroup[]; articles: ArticleLink[]; zakat: boolean; cub?: string}) {
  const [p] = useProgress(), wait = useWait(), times = useTimes(), today = useToday(), d = t.today
  useSky(times)
  useWelcome()
  useLessonsFrom('/')
  // пока страница не посмотрела на календарь, берём день, в который ничего ещё не сделано
  // число то же, что у намазов: телефон может жить по часам другого города
  const date = times.state === 'ready' ? times.today.date : today
  const plan = planOf({lessons, suras, words}, p, today ?? '9999-01-01'), {next} = plan, learned = lessons.some(l => p.done[l.id])
  return (
    <div className="home day">
      <h1 className="sr">{t.nav.today}</h1>
      <SkyBand shared className="hero" view={<><div className="playful-only"><Land /></div><div className="calm-only"><Hills /></div></>}>
        <div className="wrap">
          <header className="hello">
            <p className="greeting playful-only" data-wait={wait}>{p.start === 'curious' ? t.home.helloCurious : t.home.hello}</p>
            <p className="date">{date && `${t.dates.weekday(date)}, ${t.dates.dayMonth(date)}`}</p>
            <Stats p={p} today={today} />
            <Left times={times} />
          </header>
          <DayWindows times={times} today={today} />
        </div>
        {/* Герой лёгкого вида: детёныш снежного барса. Учится вместе с человеком и не совершает намаз. */}
        {cub && <Cub svg={cub} label={t.home.cub} />}
      </SkyBand>
      <div className="wrap">
        <section className="card next" data-wait={wait}>
          {plan.enough && next && <p className="enough"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 12.500l4.500 4.500 8.500-9.500" /></svg>{d.enough}</p>}
          {next ? (
            <>
              <p className="small soft">{t.stages[next.stage]}, {t.home.minutes(next.minutes)}</p>
              <h2>{next.title}</h2>
              <Link href={`/urok/${next.id}/`} className={plan.enough ? 'btn quiet' : 'btn'}>{p.at[next.id] ? t.home.resume : plan.lessons ? d.more : t.home.begin}</Link>
            </>
          ) : lessons.length ? <><h2>{t.home.allDone}</h2><p>{t.home.allDoneText}</p></> : <><h2>{t.home.none}</h2><p>{t.home.noneText}</p></>}
          {!next && learned && <Link href="/povtorenie/" className="btn">{t.home.review}</Link>}
          <div className="playful-only"><GoalBar p={p} today={today} /></div>
        </section>
      </div>
      <section aria-labelledby="also">
        <h2 id="also" className="sr">{d.also}</h2>
        <div className="strips">
          <CityAsk times={times} /><InstallStrip />
          {today && <><DueStrip kind="sura" list={plan.suras} /><DueStrip kind="words" list={plan.words} />{next && plan.review && <ReviewStrip weak={plan.review.weak > 0} />}</>}
          {duas.length > 0 && <DuaStrip byHour={duas} />}<RamadanStrip times={times} />{zakat && <ZakatStrip />}
        </div>
      </section>
      <Daily list={articles} today={today} />
    </div>
  )
}
/** Спокойный вид: сколько осталось до намаза, крупно. */
function Left({times}: {times: Times}) {
  if (times.state !== 'ready') return null
  const {next, city, clock} = times
  return <div className="left calm-only"><p>{cityName(city)}, {clock}</p><p className="big">{t.times.left(next.inMinutes)}</p><p className="until">{t.times.until(t.prayers[next.id])}</p></div>
}
function ReviewStrip({weak}: {weak: boolean}) {
  return (
    <Link href="/povtorenie/" className="dua-strip">
      <svg className="quiz" viewBox="0 0 66 66" aria-hidden="true">
        <rect x="18" y="8" width="36" height="46" rx="7" fill="#c98a1e" transform="rotate(11 36 31)" /><rect x="14" y="9" width="36" height="46" rx="7" fill="#f2ba38" transform="rotate(3 32 32)" />
        <rect x="10" y="11" width="36" height="46" rx="7" fill="#fff6e0" /><path d="M21.500 28.500c0-4 3-6.500 6.700-6.500s6.600 2.400 6.600 5.900c0 4.600-6.300 5-6.300 9.600M28.400 44.300v.2" fill="none" stroke="#0e7c7b" strokeWidth="4.400" strokeLinecap="round" />
      </svg>
      <span><b>{t.today.review}</b><span>{weak ? t.today.weak : t.today.reviewText}</span></span><Go />
    </Link>
  )
}
/** Статья дня: каждый день другая, у всех одна и та же. */
function Daily({list, today}: {list: ArticleLink[]; today: string | null}) {
  const a = articleOfDay(list, today ?? '2000-01-01')
  if (!a) return null
  return (
    <div className="wrap" data-wait={today ? 'no' : 'yes'}>
      <Link href={articleUrl(a.id)} className="daily">
        <Still group={a.group} />
        <span><span className="small">{t.today.article}</span><b>{a.title}</b><span>{a.lead}</span></span>
      </Link>
    </div>
  )
}
