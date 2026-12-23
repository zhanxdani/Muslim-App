/**
 * Раскрытые танвины в тексте Комплекса короля Фахда записаны старыми кодами: свои знаки появились в Юникоде позже
 * (unicode.org/L2/L2017/17377-proposal-tanwin-inline.html). Текст храним как в источнике, а показываем правильным знаком,
 * иначе шрифт рисует на этом месте другую огласовку.
 */
const NOW: Record<string, string> = {'\u0657': '\u08f0', '\u065e': '\u08f1', '\u0656': '\u08f2'}
export const mushaf = (s: string) => s.replace(/[\u0656\u0657\u065e]/g, c => NOW[c]!)

/** Знак конца аята с номером. */
export const ayahEnd = (n: number) => `\u06dd${String(n).replace(/\d/g, d => String.fromCharCode(0x660 + +d))}`
