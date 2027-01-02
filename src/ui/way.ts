export type Way = 'right' | 'left' | 'in' | 'out'
/** Разделы в том же порядке, что и вкладки меню. «Время намаза» открывается из «Сегодня», а «Рамадан» из него, «Дуа и зикр», «Кибла» и «Движения намаза» внутри «Намаза», «Закят» и «Вблизи» внутри «Статей», установка на телефон внутри «Профиля». */
const ORDER = ['', 'put', 'namaz', 'koran', 'enciklopediya', 'profil']
export type Tab = 'today' | 'path' | 'prayer' | 'quran' | 'wiki' | 'profile'
const TABS: Tab[] = ['today', 'path', 'prayer', 'quran', 'wiki', 'profile']
const parts = (url: string) => (url.split(/[?#]/)[0] ?? '').split('/').filter(Boolean)
/** Экран без меню: урок, проверка, намаз по шагам, слова дуа и чётки, сура, заучивание суры и слов намаза, аккаунт. */
const solo = ([a = '', b, c]: string[]) => ['urok', 'stupen', 'start', 'povtorenie', 'akkaunt'].includes(a) || (a === 'namaz' && !!b && b !== 'pozy' && (b !== 'naizust' || !!c)) || (a === 'dua' && !!b) || (a === 'koran' && (b === 'sura' || !!c))
/** Где раздел лежит и насколько глубоко. */
const INSIDE: Record<string, [tab: string, deep: number]> = {vremya: ['', 1], ramadan: ['', 2], dua: ['namaz', 1], kibla: ['namaz', 1], zakyat: ['enciklopediya', 1], vblizi: ['enciklopediya', 1], ustanovka: ['profil', 1]}
const spot = ([a = '', b]: string[]): [number, number] => { const inside = INSIDE[a]; return inside ? [ORDER.indexOf(inside[0]), inside[1]] : [ORDER.indexOf(a), b ? 1 : 0] }

/** Куда едет экран: вкладки в сторону нажатой, вглубь вправо, назад влево. Экран без меню раскрывается из точки нажатия (in) и сворачивается в неё (out). */
export function wayOf(from: string, to: string): Way {
  const a = parts(from), b = parts(to), sa = solo(a), sb = solo(b)
  if (sa !== sb) return sb ? 'in' : 'out'
  if (sa) return a[0] === 'koran' && b[0] !== 'koran' ? 'left' : 'right'
  const [i, deep] = spot(a), [j, deeper] = spot(b)
  return i === j ? (deeper < deep ? 'left' : 'right') : j < i ? 'left' : 'right'
}
/** Вкладка меню, которая горит на этой странице. На экране без меню и на несуществующей странице никакая. */
export function tabOf(url: string): Tab | undefined {
  const at = parts(url)
  return solo(at) ? undefined : TABS[spot(at)[0]]
}
/** Раздел экрана без меню: по нему берётся цвет, которым экран раскрывается. undefined: обычный песочный. */
export function worldOf(url: string): string | undefined {
  const [a = '', b = ''] = parts(url)
  if (!solo(parts(url))) return
  if (a === 'urok') return b.split('-')[0]
  if (a === 'stupen') return b
  if (a === 'koran' || b === 'naizust') return 'quran'
  return a === 'namaz' ? 'prayer' : a === 'dua' ? 'dua' : undefined
}
/** Одна и та же страница: отличаются разве что место на ней и вопрос в адресе. */
export const samePage = (a: string, b: string) => parts(a).join('/') === parts(b).join('/')
/** Экран без меню. */
export const alone = (url: string) => solo(parts(url))
