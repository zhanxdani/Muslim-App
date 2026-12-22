'use client'
import {t} from '@/i18n/ru'
import {useProgress} from '@/progress/store'
import {Choice} from './Choice'

export function LookSwitch() {
  const [p, update] = useProgress()
  return <Choice name="look" legend={t.look.title} value={p.look} onChange={look => update(p => ({...p, look}))} options={[['playful', t.look.playful], ['calm', t.look.calm]]} />
}
