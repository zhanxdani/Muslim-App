import Link from './Go'
import type {Marked} from '@/content/load'
import {articleSources, poseArt, type Article, type Book} from '@/content/schema'
import {config} from '@/config'
import {t} from '@/i18n/ru'
import {mushaf} from '@/quran/mushaf'
import {articleUrl, type around, type Ref} from '@/wiki/links'
import {DraftBadge} from './DraftBadge'
import {MODEL_OF, shown} from './stage/list'
import {Stage} from './stage/Stage'
import {Still} from './stage/Stills'
import {Picture, type Art} from './Pose'
import {PoseBySex} from './PoseBySex'
import {QuranCredit} from './QuranCredit'
import {Report} from './Report'
import {SkyBand} from './scene/Land'
import {Shell} from './Shell'
import {QuranLink, Sources} from './Sources'

/** choose: показать кнопки «Для мужчин / Для женщин». На странице они стоят один раз, у первой позы. */
function Part({part, art, choose, className = ''}: {part: Article['what']; art: Art; choose: boolean; className?: string}) {
  const {title, body, steps, points, after, assetId, pose} = part
  return (
    <section className={`part ${className}`}>
      <h2>{title}</h2>
      {assetId && <div className="view shown"><div className="poses"><Picture svg={art[assetId]!} label={title} /></div></div>}
      {pose && <PoseBySex choose={choose} id={pose} title={title} art={Object.fromEntries(poseArt(pose).map(id => [id, art[id]!]))} />}
      <p>{body}</p>
      {steps && <ol>{steps.map(s => <li key={s}>{s}</li>)}</ol>}
      {points && <ul>{points.map(s => <li key={s}>{s}</li>)}</ul>}
      {after && <p>{after}</p>}
    </section>
  )
}
function Links({title, list, href}: {title: string; list: Ref[]; href: (id: string) => string}) {
  return list.length ? <section aria-label={title}><h3>{title}</h3><ul className="often">{list.map(x => <li key={x.id}><Link href={href(x.id)} prefetch={false}>{x.title}</Link></li>)}</ul></section> : null
}
export function ArticleView({article: a, near, books, art, quran}: {article: Marked<Article>; near: ReturnType<typeof around>; books: Book[]; art: Art; quran: boolean}) {
  const from = quran ? `enciklopediya/${a.id}` : undefined, {ayah, hadith, note} = a.proof, parts = [a.what, a.how, a.why], first = parts.findIndex(p => p.pose), model = shown(config.mode).find(m => m === MODEL_OF[a.id])
  return (
    <Shell active="wiki">
      <SkyBand shared className="top"><div className="wrap">
        <Link className="up" href="/enciklopediya/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 5l-7 7 7 7" /></svg>{t.wiki.back}</Link>
        <h1>{a.title}</h1>
      </div></SkyBand>
      <div className="wrap entry">
        <article className="card paper">
          <p className="lead">{a.lead}</p>
          <DraftBadge approved={a.approved} review={a.review} />
          {model && (
            <figure className="model">
              <Stage model={model} label={t.stage.names[model]} still={<Still model={model} />} />
              <figcaption><span>{t.stage.names[model]}</span><Link href={`/vblizi/#${model}`} prefetch={false}>{t.stage.more}</Link></figcaption>
            </figure>
          )}
          {parts.map((p, i) => <Part key={p.title} part={p} art={art} choose={i === first} className={i === 2 ? 'reason' : ''} />)}
          <section className="part">
            <h2>{t.wiki.proof}</h2>
            {ayah && (
              <blockquote className="ayah">
                <p className="arabic" lang="ar" dir="rtl">{mushaf(ayah.arabic)}</p>
                <p className="lines">{ayah.translation}</p>
                <footer className="small"><QuranLink {...ayah} from={from} /></footer>
              </blockquote>
            )}
            {hadith && <blockquote className="ayah"><p>{hadith.text}</p><footer className="small soft">{hadith.collection}, {t.sources.number} {hadith.number}</footer></blockquote>}
            {note && <p>{note}</p>}
          </section>
          {a.others && (
            <section className="part">
              <h2>{t.wiki.others}</h2>
              {a.others.map(o => (
                <div className="schools" key={o.topic}>
                  <h3>{o.topic}</h3>
                  <dl>{o.says.map(s => <div key={s.schools[0]}><dt>{s.schools.map(k => <span key={k} data-school={k}>{t.wiki.schools[k]}</span>)}</dt><dd>{s.text}</dd></div>)}</dl>
                </div>
              ))}
            </section>
          )}
          <p className="soft small">{t.wiki.base}</p>
        </article>
        <aside className="beside">
          {near.tools.map(x => <Link key={x.href} className="btn" href={x.href} prefetch={false}>{x.label}</Link>)}
          <Links title={t.wiki.lessons} list={near.lessons} href={id => `/urok/${id}/`} />
          <Links title={t.wiki.see} list={near.see} href={articleUrl} />
          <Sources items={articleSources(a)} books={books} from={from} />
          {ayah && <QuranCredit />}
          <Report place={a.id} />
        </aside>
      </div>
    </Shell>
  )
}
