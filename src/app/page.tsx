import {t} from '@/i18n/ru'
import {Shell} from '@/ui/Shell'
export default function Home() {
  return <Shell active="path"><h1>{t.home.title}</h1></Shell>
}
