import type {Metadata} from 'next'
import Link from '@/ui/Go'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {aboutFast} from '@/content/schema'
import {shelf} from '@/dua/shelves'
import {t} from '@/i18n/ru'
import {mushaf} from '@/quran/mushaf'
import {DraftBadge} from '@/ui/DraftBadge'
import {FastAnswers} from '@/ui/FastAnswers'
import {RamadanTop} from '@/ui/Ramadan'
import {Report} from '@/ui/Report'
import {Shell} from '@/ui/Shell'
import {Sources} from '@/ui/Sources'
import {articleUrl, TOOLS} from '@/wiki/links'

const r = t.ramadan, LESSON = 'life-01', MORE = ['post', 'vospolnenie-posta', 'taravih', 'noch-kadyr', 'sadaka', 'oraza-ayt']
export const metadata: Metadata = {title: r.title, description: r.text}

export default function RamadanPage() {
  const all = loadContent(config.mode), from = loadQuran(config.mode) ? 'ramadan' : undefined
  const duas = shelf(all.duas, 'ramadan')
  const answers = aboutFast(all.answers).map(a => ({...a, sources: plain(a.sources)})), articles = MORE.flatMap(id => all.articles.filter(a => a.id === id).map(({id, title}) => ({id, title})))
  const lesson = all.lessons.find(l => l.id === LESSON), books = all.books.filter(b => answers.some(a => a.sources.some(s => s.kind === 'book' && s.bookId === b.id)))
  return (
    <Shell active="times" sky="isha">
      <RamadanTop articles={articles} />
      <div className="wrap ram-body">
        {answers.length ? <FastAnswers rows={answers} books={books} from={from} /> : <p className="card">{r.soon}</p>}
        <div className="ram-side">
          {duas.length > 0 && (
            <section aria-labelledby="dua" className="duas">
              <h2 id="dua">{r.duas}</h2>
              {duas.map(d => (
                <article key={d.id} aria-labelledby={d.id}>
                  <h3 id={d.id}>{d.title}</h3>
                  <p>{d.when}</p>
                  <p className="arabic" lang="ar" dir="rtl">{mushaf(d.arabic)}</p>
                  <p className="translit">{d.translit}</p>
                  <p>{d.translation}</p>
                  {d.note && <p className="small soft">{d.note}</p>}
                  <DraftBadge approved={d.approved} review={d.review} />
                  <Sources items={plain(d.sources)} books={all.books} from={from} />
                  <Report place={d.id} />
                </article>
              ))}
            </section>
          )}
          {(lesson || articles.length > 0) && (
            <section aria-labelledby="more">
              <h2 id="more">{r.more}</h2>
              <ul className="often">
                {lesson && <li><Link href={`/urok/${lesson.id}/`} prefetch={false}>{r.lesson(lesson.title)}</Link></li>}
                {articles.map(a => <li key={a.id}><Link href={articleUrl(a.id)} prefetch={false}>{a.title}</Link></li>)}
                {all.zakat && <li><Link href={TOOLS.zakyat!.href} prefetch={false}>{TOOLS.zakyat!.label}</Link></li>}
              </ul>
            </section>
          )}
        </div>
      </div>
    </Shell>
  )
}
