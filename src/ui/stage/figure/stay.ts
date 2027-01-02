import type {PoseId} from '@/content/poses'
import {BEFORE, route} from './poses'

/** Сколько секунд фигура проводит в положении, когда показывает намаз подряд: путь до него, само движение в нём и пауза, чтобы его рассмотреть. */
export const stay = (from: PoseId | undefined, to: PoseId, finger = false) => route(from ?? BEFORE[to], to, 'male').seconds + (to === 'salam' ? 4.2 : finger ? 3.6 : 0) + 1.5
