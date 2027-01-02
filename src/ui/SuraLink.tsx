import Link from 'next/link'
import type {ReactNode} from 'react'
import {readUrl} from '@/quran/place'

/** Ссылка на суру или аят. Прокруткой управляет сам экран чтения: иначе сайт вернул бы его к началу страницы. */
export const SuraLink = ({s, a, from, className, children}: {s: number; a?: number; from?: string; className?: string; children: ReactNode}) =>
  <Link className={className} href={readUrl(s, a, from)} prefetch={false} scroll={false}>{children}</Link>
