import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {Suspense} from 'react'
import {config} from '@/config'
import {loadQuran} from '@/content/quran'
import {LANG} from '@/i18n/lang'
import {t} from '@/i18n/ru'
import {Reader} from '@/ui/Reader'

export const metadata: Metadata = {title: t.quran.title}
/** Одна страница на все суры: /koran/sura/?s=2&a=255. */
export default function SuraPage() {
  const quran = loadQuran(config.mode, undefined, LANG)
  if (!quran) notFound()
  const basmala = quran.packs.get(1)![1]![0]![0]
  return <Suspense><Reader suras={quran.suras} about={quran.about.slice(0, 2)} basmala={basmala} approved={quran.approved} review={quran.review} /></Suspense>
}
