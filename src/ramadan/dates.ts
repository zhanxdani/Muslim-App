import {addDays} from '@/progress/streak'

/** kadyr: вечер, с которого начинается ночь Кадыр. source: откуда дата в Кыргызстане и в Казахстане. */
export type Month = {first: string; last: string; kadyr: string; source: {kg: string; kz: string}}
/**
 * Рамадан по календарю муфтията Казахстана. Муфтият Кыргызстана назвал тот же первый день, пока как примерный (24.kg, 19 октября 2026 года),
 * последние семь лет начало в двух странах совпадало. Начало месяца зависит от луны, муфтият может сдвинуть его на день:
 * тогда здесь меняются first, last и kadyr. Следующий год добавляют новой строкой, когда муфтият утвердит календарь.
 */
export const MONTHS: Month[] = [
  {first: '2027-02-08', last: '2027-03-08', kadyr: '2027-03-05', source: {kg: 'https://24.kg/article/mesyac-ramazan-v-kyrgyzstane-mozhet-nachatsya-8-fevralya', kz: 'https://www.muftyat.kz/kk/holiday/dini-kunder-kestesi/2026-10-16/48888-2027-zhyildyi-dni-knder-kestes-bektld/'}},
]
export const between = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)
export const monthDays = (m: Month) => Array.from({length: between(m.first, m.last) + 1}, (_, i) => addDays(m.first, i))
/** Ораза айт. */
export const feast = (m: Month) => addDays(m.last, 1)
/** Идущий или ближайший рамадан. Если следующий ещё не объявлен, последний прошедший. */
export const monthFor = (today: string, months = MONTHS) => months.find(m => today <= feast(m)) ?? months.at(-1)!
