import Link from 'next/link'
import {t} from '@/i18n/ru'
import {SkyBand} from '@/ui/scene/Land'
import {Shell} from '@/ui/Shell'
export default function NotFound() {
  return <Shell><SkyBand shared land="land" className="hero lost"><div className="wrap"><h1>{t.notFound.title}</h1><p>{t.notFound.text}</p><Link href="/" className="btn">{t.notFound.home}</Link></div></SkyBand></Shell>
}
