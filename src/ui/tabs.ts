/** Вкладки меню. «Время намаза» и «Рамадан» открываются из «Сегодня», «Дуа и зикр», «Кибла» и «Движения намаза» из «Намаза», «Закят» и «Вблизи» из «Статей», установка на телефон из «Профиля». */
export type Tab = 'today' | 'path' | 'prayer' | 'quran' | 'wiki' | 'profile'
const OF: Record<string, Tab> = {
  '': 'today', vremya: 'today', ramadan: 'today', put: 'path', namaz: 'prayer', dua: 'prayer', kibla: 'prayer',
  koran: 'quran', enciklopediya: 'wiki', zakyat: 'wiki', vblizi: 'wiki', profil: 'profile', ustanovka: 'profile',
}
const parts = (url: string) => (url.split(/[?#]/)[0] ?? '').split('/').filter(Boolean)
/** Экран без меню: урок, проверка, намаз по шагам, слова дуа и чётки, сура, заучивание суры и слов намаза, аккаунт. */
const solo = ([a = '', b, c]: string[]) => ['urok', 'stupen', 'start', 'povtorenie', 'akkaunt'].includes(a) || (a === 'namaz' && !!b && b !== 'pozy' && (b !== 'naizust' || !!c)) || (a === 'dua' && !!b) || (a === 'koran' && (b === 'sura' || !!c))

/** Вкладка, которая горит на этой странице. На экране без меню и на несуществующей странице никакая. */
export function tabOf(url: string): Tab | undefined {
  const at = parts(url)
  return solo(at) ? undefined : OF[at[0] ?? '']
}
/** Экран без меню. */
export const alone = (url: string) => solo(parts(url))
