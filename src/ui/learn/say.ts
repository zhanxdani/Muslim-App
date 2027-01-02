import {t} from '@/i18n/ru'

/** Надписи занятия. У слов намаза вместо аятов строки, а если строка одна, номер не нужен. */
export const sayOf = (kind: 'sura' | 'words') => {
  const {learn: l, words: w} = t
  return kind === 'words' ? {...l, ...w} : {...l, read: (a: number, _: number) => l.read(a), gaps: (a: number, _: number) => l.gaps(a), heart: (a: number, _: number) => l.heart(a), openAyah: (a: number, _: number) => l.openAyah(a)}
}
