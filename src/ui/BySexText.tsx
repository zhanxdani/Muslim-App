'use client'
import type {BySex} from '@/content/schema'
import {t} from '@/i18n/ru'
import {useProgress} from '@/progress/store'
import {Choice} from './Choice'

export function SexSwitch() {
  const [p, update] = useProgress()
  return <Choice name="sex" legend={t.sex.title} value={p.sex} onChange={sex => update(p => ({...p, sex}))} options={[['male', t.sex.male], ['female', t.sex.female]]} />
}
/** Различия для мужчин и женщин. Пока человек не выбрал, видны оба варианта. */
export function BySexText({text}: {text: BySex}) {
  const [{sex}] = useProgress()
  if (sex) return <p>{text[sex]}</p>
  return <><p><b>{t.sex.male}:</b> {text.male}</p><p><b>{t.sex.female}:</b> {text.female}</p></>
}
