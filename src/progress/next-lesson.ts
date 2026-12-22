import type {Stage} from '@/content/schema'
import type {Progress} from './store'

/** Что предложить дальше: начатый урок, затем первый непройденный от ступени, которую человек выбрал при первом запуске. */
export function nextLesson<L extends {id: string; stage: Stage}>(lessons: L[], p: Progress): L | null {
  const left = lessons.filter(l => !p.done[l.id])
  return left.find(l => p.at[l.id]) ?? (p.start === 'refresh' ? left.find(l => l.stage === 'prayer') : undefined) ?? left[0] ?? null
}
