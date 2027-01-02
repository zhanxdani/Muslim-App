import {siteLearn, siteWords} from '@/content/learn'
import {lessonLinks} from '@/content/lesson-links'
import {siteContent} from '@/content/site'
import {shelves} from '@/dua/shelves'
import {Shell} from '@/ui/Shell'
import {Today} from '@/ui/Today'

export default function TodayPage() {
  const {lessons, articles, art, duas, zakat} = siteContent()
  const suras = siteLearn()?.suras.map(({info: {n, name, ayahs}}) => ({id: String(n), name, of: ayahs, href: `/koran/naizust/${n}/`})) ?? []
  const words = siteWords()?.items.map(({id, title, parts}) => ({id, name: title, of: parts.length, href: `/namaz/naizust/${id}/`})) ?? []
  // порядок по имени страницы один на всех языках, и статья дня тоже одна
  const daily = articles.map(({id, group, title, lead}) => ({id, group, title, lead})).sort((a, b) => (a.id < b.id ? -1 : 1))
  return <Shell active="today"><Today lessons={lessonLinks(lessons)} suras={suras} words={words} duas={shelves(duas).map(s => s.group)} articles={daily} zakat={!!zakat} cub={art['hero-cub']} /></Shell>
}
