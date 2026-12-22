import Link from 'next/link'
import {t} from '@/i18n/ru'
import {Shell} from '@/ui/Shell'
export default function NotFound() {
  return <Shell><h1>{t.notFound.title}</h1><p>{t.notFound.text}</p><Link href="/" className="btn">{t.notFound.home}</Link></Shell>
}
