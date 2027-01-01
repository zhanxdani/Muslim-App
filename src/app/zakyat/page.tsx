import type {Metadata} from 'next'
import {config} from '@/config'
import {siteContent} from '@/content/site'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {zakatParts} from '@/content/schema'
import {t} from '@/i18n/ru'
import {AnswerItem} from '@/ui/AnswerItem'
import {DraftBadge} from '@/ui/DraftBadge'
import Link from '@/ui/Go'
import {Report} from '@/ui/Report'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'
import {Sources} from '@/ui/Sources'
import {ZakatPage, type Rules} from '@/ui/zakat/Zakat'
import {articleUrl} from '@/wiki/links'

const z = t.zakat, LESSON = 'life-02', MORE = ['zakyat', 'sadaka']
/** Агентство «Кабар», 17 февраля 2025 года: муфтият объявил, что закят и битир-садака принимают в мечетях по QR-коду. */
const FUND_KG = 'https://kabar.kg/news/lkd-bitir-sadaga-menen-zeketti-qr-kod-arkyluu-chogultuu-sistemasy-ishke-kirdi-muftiyat/'
export const metadata: Metadata = {title: z.title, description: z.text}
/** Источники стоят внизу одним списком, в расчёт они не нужны. */
const bare = <T extends {sources: unknown}>({sources: _, ...rest}: T) => rest

export default function Page() {
  const all = siteContent(), from = loadQuran(config.mode) ? 'zakyat' : undefined, rules = all.zakat
  const answers = all.answers.filter(a => a.group === 'zakat').map(a => ({...a, sources: plain(a.sources)}))
  const lesson = all.lessons.find(l => l.id === LESSON), articles = MORE.flatMap(id => all.articles.filter(a => a.id === id))
  const calc: Rules | undefined = rules && {nisab: bare(rules.nisab), fields: rules.fields.map(bare), skip: bare(rules.skip), year: rules.year.text, herd: bare(rules.herd)}
  const rest = (
    <>
      {rules && (
        <section className="zak-give" aria-labelledby="give">
          <h2 id="give">{z.to}</h2>
          <div>
            <div data-can="yes"><h3>{z.yes}</h3><ul>{rules.give.yes.map(p => <li key={p}>{p}</li>)}</ul></div>
            <div data-can="no"><h3>{z.no}</h3><ul>{rules.give.no.map(p => <li key={p}>{p}</li>)}</ul></div>
            <div><h3>{z.how}</h3><ol>{rules.give.how.map(p => <li key={p}>{p}</li>)}</ol><p>{z.fund} {z.fundKg} <a href={FUND_KG}>{z.fundKgLink}</a>. {z.fundKz} <a href="https://zeket.online/">{z.fundKzLink}</a>.</p></div>
          </div>
        </section>
      )}
      <div className="zak-asks">
        <section aria-labelledby="asks">
          <h2 id="asks">{z.answers}</h2>
          {answers.length ? <div className="cans">{answers.map(a => <AnswerItem key={a.id} a={a} books={all.books} from={from} />)}</div> : <p>{z.soon}</p>}
        </section>
        <div>
          {(lesson || articles.length > 0) && (
            <section aria-labelledby="learn">
              <h2 id="learn">{z.learn}</h2>
              <ul className="often">
                {lesson && <li><Link href={`/urok/${lesson.id}/`} prefetch={false}>{t.ramadan.lesson(lesson.title)}</Link></li>}
                {articles.map(a => <li key={a.id}><Link href={articleUrl(a.id)} prefetch={false}>{t.qibla.article(a.title)}</Link></li>)}
              </ul>
            </section>
          )}
          {rules && (
            <section aria-labelledby="rules">
              <h2 id="rules">{z.rules}</h2>
              <DraftBadge approved={rules.approved} review={rules.review} />
              <Sources items={plain(zakatParts(rules).flatMap(p => p.sources))} books={all.books} from={from} />
              <Report place={rules.id} />
            </section>
          )}
        </div>
      </div>
    </>
  )
  return (
    <Shell active="wiki">
      {calc ? <ZakatPage rules={calc}>{rest}</ZakatPage> : (
        <>
          <SkyBand shared className="top"><div className="wrap"><h1>{z.title}</h1><p>{z.text}</p></div></SkyBand>
          <div className="wrap zak-rest"><p className="card">{z.soonCalc}</p>{rest}</div>
        </>
      )}
    </Shell>
  )
}
