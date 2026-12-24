import type {Metadata} from 'next'
import {config} from '@/config'
import {loadContent} from '@/content/load'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {t} from '@/i18n/ru'
import {AnswerItem} from '@/ui/AnswerItem'
import Link from '@/ui/Go'
import {QiblaPage} from '@/ui/qibla/Qibla'
import {Shell} from '@/ui/Shell'
import {articleUrl} from '@/wiki/links'

const q = t.qibla, LESSON = 'prayer-04', ARTICLE = 'kibla'
export const metadata: Metadata = {title: q.title, description: q.text}

export default function Page() {
  const all = loadContent(config.mode), from = loadQuran(config.mode) ? 'kibla' : undefined
  const answers = all.answers.filter(a => a.group === 'qibla').map(a => ({...a, sources: plain(a.sources)}))
  const lesson = all.lessons.find(l => l.id === LESSON), article = all.articles.find(a => a.id === ARTICLE)
  return (
    <Shell active="prayer">
      <QiblaPage>
        <div className="wrap qib-asks">
          <section aria-labelledby="asks">
            <h2 id="asks">{q.answers}</h2>
            {answers.length ? <div className="cans">{answers.map(a => <AnswerItem key={a.id} a={a} books={all.books} from={from} />)}</div> : <p>{q.soon}</p>}
          </section>
          {(lesson || article) && (
            <section aria-labelledby="learn">
              <h2 id="learn">{q.learn}</h2>
              <ul className="often">
                {lesson && <li><Link href={`/urok/${lesson.id}/`} prefetch={false}>{t.ramadan.lesson(lesson.title)}</Link></li>}
                {article && <li><Link href={articleUrl(article.id)} prefetch={false}>{q.article(article.title)}</Link></li>}
              </ul>
            </section>
          )}
        </div>
      </QiblaPage>
    </Shell>
  )
}
