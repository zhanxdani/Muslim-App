import type {Metadata} from 'next'
import {config} from '@/config'
import {siteContent} from '@/content/site'
import {plain} from '@/content/plain'
import {loadQuran} from '@/content/quran'
import {t} from '@/i18n/ru'
import {ReviewPlayer} from '@/ui/ReviewPlayer'

export const metadata: Metadata = {title: t.review.title}
export default function ReviewPage() {
  const {lessons, books, art} = siteContent()
  return <ReviewPlayer questions={plain(lessons.flatMap(l => l.questions.map(q => ({...q, id: `${l.id}/${q.id}`, lesson: l.id, approved: l.approved}))))} books={books} cub={art['hero-cub']} quran={!!loadQuran(config.mode)} />
}
