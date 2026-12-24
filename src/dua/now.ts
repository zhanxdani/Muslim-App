import {USUAL, type Marks} from '@/ui/scene/sky'

export type Moment = 'morning' | 'zikr' | 'evening' | 'sleep'
const NOON = 720
/** Что предложить сейчас: с фаджра до полудня утренние слова, с асра до иши вечерние, после иши слова перед сном. Летом иша бывает после полуночи. */
export function duaNow(minute: number, [fajr, , asr, , isha]: Marks = USUAL): Moment {
  if (isha > asr ? minute >= isha || minute < fajr : minute >= isha && minute < fajr) return 'sleep'
  return minute >= fajr && minute < NOON ? 'morning' : minute >= NOON && minute < asr ? 'zikr' : 'evening'
}
