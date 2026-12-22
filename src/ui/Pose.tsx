import type {PoseId, Sex} from '@/content/schema'
import {t} from '@/i18n/ru'

export type Art = Record<string, string>
/** Рисунок из content/art. Содержимое наше собственное, поэтому вставляется как есть. */
export function Picture({svg, label}: {svg: string; label: string}) {
  return <div className="art" role="img" aria-label={label}><div aria-hidden="true" dangerouslySetInnerHTML={{__html: svg}} /></div>
}
/** Поза для мужчин и женщин. Пока человек не выбрал, видны обе. */
export function Pose({id, sex, art, title}: {id: PoseId; sex?: Sex | null; art: Art; title: string}) {
  const shown: Sex[] = sex ? [sex] : ['male', 'female']
  return <div className="poses">{shown.map(s => <Picture key={s} svg={art[`pose-${id}-${s}`]!} label={t.prayer.pose(title, s)} />)}</div>
}
