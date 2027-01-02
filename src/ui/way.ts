export type Way = 'right' | 'left' | 'in' | 'out'
/** Разделы в том же порядке, что и вкладки меню. Рамадан живёт внутри «Времени», «Дуа и зикр» и «Кибла» внутри «Намаза», «Закят» и «Вблизи» внутри «Статей», установка на телефон внутри «Профиля». */
const ORDER = ['', 'namaz', 'koran', 'vremya', 'enciklopediya', 'profil']
const parts = (url: string) => (url.split(/[?#]/)[0] ?? '').split('/').filter(Boolean)
/** Экран без меню: урок, проверка, намаз по шагам, слова дуа и чётки, сура, заучивание суры и слов намаза, аккаунт. */
const solo = ([a = '', b, c]: string[]) => ['urok', 'stupen', 'start', 'povtorenie', 'akkaunt'].includes(a) || (a === 'namaz' && !!b && (b !== 'naizust' || !!c)) || (a === 'dua' && !!b) || (a === 'koran' && (b === 'sura' || !!c))
const INSIDE: Record<string, string> = {ramadan: 'vremya', dua: 'namaz', kibla: 'namaz', zakyat: 'enciklopediya', vblizi: 'enciklopediya', ustanovka: 'profil'}
const spot = ([a = '', b]: string[]) => (INSIDE[a] ? [ORDER.indexOf(INSIDE[a]), 1] : [ORDER.indexOf(a), b ? 1 : 0]) as [number, number]

/** Куда едет экран: вкладки в сторону нажатой, вглубь вправо, назад влево. Экран без меню раскрывается из точки нажатия (in) и сворачивается в неё (out). */
export function wayOf(from: string, to: string): Way {
  const a = parts(from), b = parts(to), sa = solo(a), sb = solo(b)
  if (sa !== sb) return sb ? 'in' : 'out'
  if (sa) return a[0] === 'koran' && b[0] !== 'koran' ? 'left' : 'right'
  const [i, deep] = spot(a), [j, deeper] = spot(b)
  return i === j ? (deeper < deep ? 'left' : 'right') : j < i ? 'left' : 'right'
}
