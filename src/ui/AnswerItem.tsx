import type {Marked} from '@/content/load'
import type {Answer, Book, Verdict} from '@/content/schema'
import {t} from '@/i18n/ru'
import {DraftBadge} from './DraftBadge'
import {Report} from './Report'
import {Sources} from './Sources'

const ICONS: Record<Verdict, string> = {ok: 'M5 12.500l4.500 4.500L19 7.500', breaks: 'M6.500 6.500l11 11M17.500 6.500l-11 11', stop: 'M9 6v12M15 6v12', later: 'M12 6.500V12l4 2.500', ask: 'M8.500 9a3.500 3.500 0 1 1 5.200 3.100c-1.200.7-1.700 1.300-1.700 2.400M12 18.200v.1'}

/** Вопрос, под ним ответ одной строкой, объяснение и источники. У ответов о посте итог виден, не открывая. */
export function AnswerItem({a, books, from}: {a: Marked<Answer>; books: Book[]; from?: string}) {
  return (
    <details>
      <summary><b>{a.q}</b>{a.verdict && <span className="verdict" data-verdict={a.verdict}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[a.verdict]} /></svg>{t.ramadan.verdicts[a.verdict]}</span>}</summary>
      <div className="said">
        <p className="short">{a.short}</p>
        <p>{a.body}</p>
        <DraftBadge approved={a.approved} review={a.review} />
        <Sources items={a.sources} books={books} from={from} />
        <Report place={a.id} />
      </div>
    </details>
  )
}
