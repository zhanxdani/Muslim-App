import type {PoseId, Sex} from '@/content/schema'

export type Art = Record<string, string>
/** Рисунок из content/art. Содержимое наше собственное, поэтому вставляется как есть. */
export function Picture({svg, label}: {svg: string; label: string}) {
  return <div className="art" role="img" aria-label={label}><div aria-hidden="true" dangerouslySetInnerHTML={{__html: svg}} /></div>
}
export const Pose = ({id, sex, art, label}: {id: PoseId; sex: Sex; art: Art; label: string}) => <Picture svg={art[`pose-${id}-${sex}`]!} label={label} />
