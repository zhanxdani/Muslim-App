import type {Metadata} from 'next'
import {lessonLinks} from '@/content/lesson-links'
import {siteContent} from '@/content/site'
import {t} from '@/i18n/ru'
import {Road} from '@/ui/Road'
import {Shell} from '@/ui/Shell'

export const metadata: Metadata = {title: t.home.title}
export default function RoadPage() {
  const {lessons, tests} = siteContent()
  return <Shell active="path"><Road lessons={lessonLinks(lessons)} tests={tests.map(t => t.stage)} /></Shell>
}
