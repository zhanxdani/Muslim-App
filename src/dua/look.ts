import type {DuaGroup} from '@/content/schema'
import type {Sky} from '@/ui/scene/sky'

/** Время дня: у этих полок окна с небом. У остальных камни на нитке. */
export const HOURS = ['morning', 'after', 'evening', 'sleep'] as const satisfies DuaGroup[]
/** Небо, под которым говорят эти слова. */
export const SKY: Record<DuaGroup, Sky> = {morning: 'fajr', after: 'day', evening: 'asr', sleep: 'isha', mosque: 'day', home: 'asr', food: 'day', hard: 'fajr', people: 'day', ask: 'maghrib', forgive: 'isha', zikr: 'maghrib', ramadan: 'isha'}
/** Камень полки. Цвета в looks.css. */
export const STONE: Record<DuaGroup, string> = {morning: 'amber', after: 'jade', evening: 'garnet', sleep: 'lapis', mosque: 'turquoise', home: 'wood', food: 'carnelian', hard: 'lapis', people: 'jade', ask: 'amber', forgive: 'pearl', zikr: 'garnet', ramadan: 'night'}
