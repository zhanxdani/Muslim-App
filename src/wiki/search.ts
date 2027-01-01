import type {Article} from '@/content/schema'
import {LANG, type Lang} from '@/i18n/lang'
import {fold} from '@/quran/search'

/** То, что нужно списку: сами статьи в страницу списка не попадают. */
export type Row = Pick<Article, 'id' | 'title' | 'also' | 'lead'>

const SMALL = new Set('а без в во для до за и из или как к ко ли мне можно на надо не нужно о об от по почему при про с со такое такой такая у что чем это зачем когда'.split(' '))
const ENDING = /(ами|ями|ого|его|ому|ему|ими|ыми|ов|ев|ей|ам|ям|ах|ях|ом|ем|ой|ый|ий|их|ых)$/, VOWELS = /[аеёиоуыэюяьй]+$/
/** Слово без падежного окончания: «омовения» и «омовением» ищут одно и то же. */
function stem(w: string): string {
  const cut = (s: string, r: RegExp) => { const x = s.replace(r, ''); return x.length < 3 ? s : x }
  return cut(w.length > 4 ? cut(w, ENDING) : w, VOWELS)
}

const words = (s: string) => s.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean)

/** Кыргызские буквы часто набирают русскими. Остальное не трогаем: в «суу» и «жаан» двойная буква важна. */
const plain = (w: string) => w.replace(/[өүңё]/g, c => ({ө: 'о', ү: 'у', ң: 'н', ё: 'е'})[c]!)
/** Кыргызские служебные слова и вопросы: «болобу», «керекпи», «эмне үчүн». */
const SMALL_KY = new Set('ал бар бул деген эгер эмне эмнеден эмнеге эмнени жана же жок кандай канча кантип качан кайсы керек керекпи мүмкүн мүмкүнбү менен болот болобу ооба түрү убакта ушул үчүн эле'.split(' ').map(plain))
/** Окончания: множественное число, принадлежность, падежи, «если», «не», прошедшее время, имя действия. */
const TAIL = '[лдт][аео]р|[ндт][иыу]н?|[гк][аео]|[дт][аео]н?|н[аео]н?|[иыу]?[мн]|с?[иыу]|[иыу]?[бн][иыу]з|с[аео]м?|[мпб][аео]|[гк][аео]н|д[иыу]м|[аеиоуы]?п|уу|оо'
const CHAIN = new RegExp(`^(${TAIL}){0,4}$`), ONE = new RegExp(`^(${TAIL})$`)
/** Слово и все его начала, которые остаются, если по одному снимать окончания: «дааратынын», «дааратын», «даарат». */
function roots(w: string): string[] {
  const all = new Set([w])
  for (const x of all) for (let n = 1; n <= 4 && x.length - n >= 3; n++) if (ONE.test(x.slice(-n))) all.add(x.slice(0, -n))
  return [...all]
}
/** Корень и после него одни окончания: «кан» и «канды», но не «канча». */
const whole = (root: string, w: string) => w.startsWith(root) && CHAIN.test(w.slice(root.length))
/** Длинный корень годится и как начало слова. На стыке к и п звучат как г и б: «жүрөк», «жүрөгү». */
const near = (root: string, w: string) => (root.length > 3 ? w.startsWith(root.replace(/[кгпб]$/, '')) : whole(root, w))

/** Как слово запроса сошлось со словом текста: целиком, началом или никак. */
type Ask = (w: string) => 'whole' | 'part' | false
function asking(word: string, ky: boolean): Ask | null {
  const q = fold(stem(word)), russian = (w: string) => fold(w).startsWith(q)
  if (!q) return null
  if (!ky) return w => russian(w) && 'whole'
  // в кыргызской сборке ищут на обоих языках: слово подходит, если нашлось хотя бы по одному
  const own = plain(word), all = roots(own)
  return w => { const x = plain(w); return all.some(r => whole(r, x)) ? 'whole' : (x.startsWith(own) || (q.length > 2 && russian(w)) || all.some(r => near(r, x))) && 'part' }
}

/** Каждое слово запроса должно найтись. Выше стоят статьи, где оно в названии, потом в близких словах, потом в кратком ответе. */
export function findArticles<T extends Row>(query: string, all: T[], lang: Lang = LANG): T[] {
  const ky = lang === 'ky', typed = words(query), asked = typed.filter(w => !SMALL.has(w) && !(ky && SMALL_KY.has(plain(w)))), need = (asked.length ? asked : typed).flatMap(w => asking(w, ky) ?? [])
  // одни знаки или буквы, которых поиск не знает: искать нечего
  if (!need.length) return query.trim() ? [] : all
  const met = all.map(a => {
    const places = [a.title, a.also.join(' '), a.lead].map(x => words(x).filter(w => !ky || !SMALL_KY.has(plain(w)))), where = (ok: (w: string) => boolean) => places.findIndex(ws => ws.some(ok))
    // слово целиком важнее места: текст о крови («кан») стоит выше, чем «канча» в названии
    return {a, at: need.map(ask => { const i = where(w => ask(w) === 'whole'), j = i < 0 ? where(w => !!ask(w)) : -1; return i >= 0 ? i : j >= 0 ? j + 3 : 9 })}
  })
  // слово есть целиком в названии или близких словах: те, где оно лишь начало другого слова, уже не нужны
  const found = need.map((_, i) => ky && met.some(x => x.at[i]! < 2)), rated = met.map(({a, at}) => ({a, at: at.map((p, i) => (found[i] && p > 2 ? 9 : p))}))
  const full = rated.map(({a, at}) => ({a, r: Math.max(...at)})).filter(x => x.r < 9)
  // sort устойчива: при равенстве остаётся порядок энциклопедии
  if (full.length || !ky) return full.sort((x, y) => x.r - y.r).map(x => x.a)
  // у кыргызских глаголов форм слишком много. Если всех слов вопроса вместе нет нигде, берём тексты, где есть самые редкие из них
  const rare = need.map((_, i) => Math.log(all.length / Math.max(1, rated.filter(x => x.at[i]! < 9).length))), sum = rare.reduce((x, y) => x + y, 0)
  return rated.map(({a, at}) => ({a, r: at.reduce((x, p, i) => x + (p < 9 ? rare[i]! : 0), 0)})).filter(x => x.r > sum * 0.4).sort((x, y) => y.r - x.r).map(x => x.a)
}
