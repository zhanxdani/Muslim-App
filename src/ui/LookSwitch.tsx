'use client'
import {t} from '@/i18n/ru'
import {Choice} from './Choice'
import {useLook} from './LookProvider'

export function LookSwitch() {
  const [look, setLook] = useLook()
  return <Choice name="look" legend={t.look.title} value={look} onChange={setLook} options={[['playful', t.look.playful], ['calm', t.look.calm]]} />
}
