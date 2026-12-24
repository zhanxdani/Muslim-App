import {DUA_GROUPS, type Dua, type DuaGroup} from '@/content/schema'

/** Дуа на своей полке: повод и число повторений уже взяты у неё. */
export type OnShelf<T> = T & {repeat?: number}
export function shelf<T extends Dua>(all: T[], group: DuaGroup): OnShelf<T>[] {
  return all.flatMap(d => d.places.filter(p => p.group === group).map(p => ({p, d}))).sort((a, b) => a.p.order - b.p.order)
    .map(({p, d}) => ({...d, when: p.when ?? d.when, repeat: p.repeat}))
}
/** Полки, на которых в этой сборке что-то стоит. */
export const shelves = (all: Dua[]) => DUA_GROUPS.map(group => ({group, count: shelf(all, group).length})).filter(s => s.count > 0)
