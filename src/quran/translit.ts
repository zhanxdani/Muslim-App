/**
 * Чтение аята русскими буквами, выведенное из самого арабского текста. Так его не нужно писать по памяти:
 * файл для заучивания сверяется с этими правилами, а сами правила повторяют суры из уроков, которые читает имам.
 * На страницы этот код не уходит: он нужен проверке.
 *
 * Знает то, что встречается в сурах для заучивания. Незнакомый знак останавливает работу, а не пропускается.
 */
type Vowel = '' | 'а' | 'и' | 'у'
/** c: русская буква, пустая у гортанных. nun: танвин, stop: здесь останавливаются. */
type Sound = {base: string; c: string; v: Vowel; long: boolean; double: boolean; nun: boolean; sukun: boolean; stop: boolean}

const LETTER: Record<string, string> = {
  ب: 'б', ت: 'т', ة: 'т', ث: 'с', ج: 'дж', ح: 'х', خ: 'х', د: 'д', ذ: 'з', ر: 'р', ز: 'з', س: 'с', ش: 'ш', ص: 'с', ض: 'д', ط: 'т', ظ: 'з',
  غ: 'г', ف: 'ф', ق: 'к', ك: 'к', ل: 'л', م: 'м', ن: 'н', ه: 'х', و: 'в', ي: 'й', ء: '', أ: '', إ: '', ئ: '', ؤ: '', ع: '', ٱ: '',
}
const SHORT: Record<string, Vowel> = {'\u064e': 'а', '\u0650': 'и', '\u064f': 'у'}
/** Танвины: обычные и раскрытые (см. mushaf.ts). */
const TANWIN: Record<string, Vowel> = {'\u064b': 'а', '\u0657': 'а', '\u064d': 'и', '\u0656': 'и', '\u064c': 'у', '\u065e': 'у'}
const SHADDA = '\u0651', SUKUN = '\u06e1', WASL = 'ٱ'
/** Протяжение и мелкий «мим»: на запись не влияют. */
const SKIP = new Set(['\u0653', '\u06e2', '\u06ed'])
/** Над такой буквой алиф только пишется. */
const SILENT = new Set(['\u0652', '\u06e0'])
/** После этих согласных «ы» вместо «и», а после них, «ра» и гортанных «ай» вместо «ей». */
const DARK = new Set([...'صضطظقخغ']), OPEN = new Set([...'صضطظقخغرأءإئؤع'])

/** Где чтение в уроках отступает от правил. Ключ: сура:аят:слово. */
const AS_IN_LESSONS: Record<string, string> = {
  '1:6:2': 'сыраатал-', '1:7:1': 'сыраатал-', '1:7:3': 'анамта', '108:1:2': 'атайнаакаль-', '113:1:2': 'аауузу', '114:1:2': 'аауузу',
  '107:5:4': 'салаатихим', // «салаат» с твёрдым «л», как в дуа после азана
  '106:1:1': 'ли-ииляяфи', // иначе три «и» подряд
  '109:1:2': 'яа айюхаль-', // «айюхан-набиййу» в ташаххуде
}
/** Слова, где первая «вав» своя, а не союз «и». */
const OWN_WAW = new Set(['وَقَبَ'])

function sounds(word: string): Sound[] {
  const out: Sound[] = [], all = [...word]
  for (const [i, x] of all.entries()) {
    const last = out.at(-1), next = all[i + 1] ?? ''
    if (SKIP.has(x) || SILENT.has(x)) continue
    const quiet = !(next in SHORT || next in TANWIN || next === SHADDA || next === SUKUN)
    if (x in SHORT) last!.v = SHORT[x]!
    else if (x in TANWIN) { last!.v = TANWIN[x]!; last!.nun = true }
    else if (x === SHADDA) last!.double = true
    else if (x === SUKUN) last!.sukun = true
    else if (x === '\u06da') last!.stop = true
    else if (x === 'ا' || x === 'ى' || x === '\u0670') { if (!SILENT.has(next) && !last!.nun && last!.v === 'а') last!.long = true }
    else if (x === '\u06e5' || x === '\u06e6') last!.long = true
    else if ((x === 'و' && last?.v === 'у' || x === 'ي' && last?.v === 'и') && quiet && !last.nun) last.long = true
    else if (x in LETTER) out.push({base: x, c: LETTER[x]!, v: '', long: false, double: false, nun: false, sukun: false, stop: false})
    else throw new Error(`Незнакомый знак U+${x.codePointAt(0)!.toString(16)} в слове «${word}»`)
  }
  return out
}

/** Гласная после согласной: «ля», «кыи», «ей». */
function voice({base, c, v, long}: Sound, start: boolean): string {
  if (base === 'ي') return v === 'а' ? (long ? (start ? 'яа' : 'йаа') : 'я') : v === 'у' ? (start ? 'ю' + (long ? 'у' : '') : 'йу' + (long ? 'у' : '')) : 'й' + v + (long ? v : '')
  if (base === 'ل' && v === 'а') return long ? 'ляя' : 'ля'
  if (base === 'ل' && v === 'у') return long ? 'луу' : 'лю'
  return c + (v === 'и' && DARK.has(base) ? 'ы' : v) + (long ? v : '')
}

/** Одна запись на каждое арабское слово. «-» в конце: слитно со следующим, «‿»: слитно и без дефиса. */
export function read(ayah: string, at: string): string[] {
  const words = ayah.split(' '), parsed = words.map(sounds), out: string[] = []
  for (const [w, all] of parsed.entries()) {
    const next = parsed[w + 1], end = !next || all.at(-1)!.stop
    let text = '', glue = ''
    for (let i = 0; i < all.length; i++) {
      const s = all[i]!, before = all[i - 1], after = all[i + 1], start = i === 0 || /(^|[ -])$/.test(text), last = i === all.length - 1
      // артикль и «соединительный» алиф: в начале аята читаются, дальше сливаются с тем, что перед ними
      if (s.base === WASL) {
        if (i === 0 && w > 0) continue
        if (i === 0) text += after!.base === 'ل' ? 'а' : 'и'
        continue
      }
      // имя Аллаха: «ллааху» после «а» и «у», «лляяхи» после «и»
      if (i > 0 && s.base === 'ل' && s.double && after?.base === 'ه') {
        const k = all.findIndex(x => x.base === 'ل'), hidden = all[0]!.base === WASL, prev = k > (hidden ? 1 : 0) ? all[k - 1]!.v : hidden ? (w ? parsed[w - 1]!.at(-1)!.v : 'а') : all[k]!.v
        text += `лл${prev === 'и' ? 'яя' : 'аа'}`
        continue
      }
      if (s.base === 'ل' && !s.v && after?.base === 'ل' && after.double && all[i + 2]?.base === 'ه') continue
      // артикль: «ль» или удвоение солнечной буквы
      if (s.base === 'ل' && !s.v && (before?.base === WASL || (before?.base === 'ل' && before.v === 'и' && i === 1))) {
        if (i === 1 && before.base === WASL && w > 0) continue // его взяло предыдущее слово
        text += after!.double ? `${after!.c}-` : w === 0 && i === 1 && before.base === WASL ? 'ль' : 'ль-'
        continue
      }
      if (before?.base === WASL && s.base === 'ل' && s.double && after?.base !== 'ه') { // «аллязии»
        text += (i > 1 ? 'ль-' : w === 0 ? 'л' : '') + voice(s, true)
        continue
      }
      const silent = !s.v && !s.sukun && !s.double
      if (silent && after?.double) continue // слилась со следующей: «абаттум»
      if (i === 0 && s.base === 'و' && s.v === 'а' && after && !OWN_WAW.has(words[w]!)) { text += after.base === WASL ? 'ва' : 'ва '; continue }
      const mute = s.c === '', doubled = s.double && !start
      if (mute && before && !before.v && /[^ -]$/.test(text)) text += '-'
      if (end && last) { // на остановке последняя гласная не читается
        text += s.base === 'ة' ? 'х' : s.v === 'а' && (s.long || s.nun) ? voice({...s, long: true}, start) : s.long && !s.nun && s.base !== 'ه' ? voice(s, start) : mute ? '' : (doubled && s.base !== 'ل' ? s.c : '') + (s.base === 'ل' ? 'ль' : s.base === 'ج' && doubled ? 'дж' : s.c)
        continue
      }
      if (!s.v) { // без гласной: «ль», «ей», «ау», удвоение гласной перед «айном»
        if (s.base === 'ع') text += before?.v ?? ''
        else if (s.base === 'ي' && before?.v === 'а') text = text.replace(/[ая]$/, before.base === 'ل' || !OPEN.has(before.base) ? 'ей' : 'ай')
        else if (s.base === 'و' && before?.v === 'а') text += 'у'
        else if (s.base === 'ن' && last && next) { const g = merge(next[0]!); text += g.c; glue = g.glue }
        else text += s.base === 'ل' ? 'ль' : s.c
        continue
      }
      if (doubled) text += s.base === 'ج' ? 'д' : s.base === 'ع' ? s.v : s.c
      if (s.base === 'ع' && doubled) continue
      text += voice(s, start)
      if (s.nun && last) { const g = merge(next![0]!); text += g.c; glue = g.glue }
    }
    // следующее слово начинается с «соединительного» алифа: долгая гласная становится краткой, артикль пишется здесь
    if (next?.[0]!.base === WASL && !end) {
      const [, l, x, h] = next, allah = l!.base === 'ل' && x!.base === 'ل' && h!.base === 'ه'
      if (all.at(-1)!.long) text = text.slice(0, -1)
      if (allah) glue = '‿'
      else { text += l!.base !== 'ل' ? '' : l!.double ? 'ль' : x!.double ? x!.c : 'ль'; glue = '-' }
    }
    out.push(AS_IN_LESSONS[`${at}:${w + 1}`] ?? text + glue)
  }
  return out
}
/** «Нун» и танвин перед следующим словом: сливаются с й, в, м, н, л и р, перед остальными остаются. */
function merge(n: Sound) {
  if (!'ويمنلر'.includes(n.base)) {
    if (n.base === 'ب') throw new Error('Нет правила для «нун» перед «ба»')
    return {c: 'н', glue: ''}
  }
  return {c: n.base === 'ل' ? 'ль' : n.c, glue: '-'}
}
/** Слова аята одной строкой. */
export const glued = (words: string[]) => words.map(w => (w.endsWith('‿') ? w.slice(0, -1) : w.endsWith('-') ? w : `${w} `)).join('').trim()
