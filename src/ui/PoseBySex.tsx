'use client'
import type {PoseId} from '@/content/schema'
import {useProgress} from '@/progress/store'
import {SexSwitch} from './BySexText'
import {Pose, type Art} from './Pose'

/** Поза в статье: мужская или женская, как человек выбрал. */
export function PoseBySex({choose, ...pose}: {choose: boolean; id: PoseId; title: string; art: Art}) {
  const [{sex}] = useProgress()
  return <div className="shown"><div className="view floor"><Pose {...pose} sex={sex} /></div>{choose && <SexSwitch />}</div>
}
