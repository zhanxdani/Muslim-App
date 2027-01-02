import {z} from 'zod'
import {STAGES} from './stages'

export const POSES = ['takbir', 'qiyam', 'ruku', 'qawma', 'sujud', 'jalsa', 'qada', 'salam'] as const
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'] as const
export const GROUPS = ['basics', 'faith', 'purity', 'prayer', 'pillars', 'daily'] as const
/** Полки ответов о посте и их итоги: пост в силе, пост нарушен, пост прерывают, спросить имама. */
export const FAST_GROUPS = ['food', 'health', 'care', 'day'] as const
export const ANSWER_GROUPS = [...FAST_GROUPS, 'qibla', 'zakat'] as const
const onFast = (group: string) => FAST_GROUPS.includes(group as never)
/** Строки расчёта закята в том порядке, в котором они стоят на странице. */
export const ZAKAT_FIELDS = ['money', 'gold', 'silver', 'goods', 'lent', 'debts'] as const
export const VERDICTS = ['ok', 'breaks', 'stop', 'later', 'ask'] as const
/** Полки дуа в том порядке, в котором они стоят в разделе. */
export const DUA_GROUPS = ['morning', 'evening', 'sleep', 'after', 'mosque', 'home', 'food', 'hard', 'people', 'ask', 'forgive', 'zikr', 'ramadan'] as const
export const SCHOOLS = ['hanafi', 'maliki', 'shafii', 'hanbali'] as const

/** Номера слов намаза: под ними же лежит выученное, рядом с номерами сур. */
export const WORD = /^[a-z]{2,20}$/

const text = z.string().trim().min(1), lang = z.enum(['ru', 'ky'])
const id = z.string().regex(/^[a-zа-яё0-9-]+$/)

/** quote: слова книги или хадиса на арабском. По ним сверяет имам, читатель видит только страницу или номер. */
export const Source = z.discriminatedUnion('kind', [
  z.strictObject({kind: z.literal('quran'), sura: z.number().int().min(1).max(114), aya: z.string().regex(/^\d+(-\d+)?$/)}),
  z.strictObject({kind: z.literal('hadith'), collection: text, number: text, quote: text.optional()}),
  z.strictObject({kind: z.literal('book'), bookId: id, page: text, quote: text.optional()}),
  /** Ответ ДУМК: только с его сайтов и сайта его фонда «Зекет». */
  z.strictObject({kind: z.literal('fatwa'), title: text, url: z.url().regex(/^https:\/\/(([a-z]+\.)?(muftyat|muftiyat|fatua)\.kz|(www\.)?muftiyat\.kg|zeket\.online)\//), quote: text.optional()}),
])
const sources = z.array(Source).min(1)
const BySex = z.strictObject({male: text, female: text})

/** Аят целиком: буквы и перевод сверяет `npm run check-quran`. */
export const Ayah = z.strictObject({sura: z.number().int().min(1).max(114), aya: z.string().regex(/^\d+(-\d+)?$/), arabic: text, translation: text})
export const Card = z.strictObject({id, title: text, body: text, why: text.optional(), bySex: BySex.optional(), assetId: id.optional(), pose: z.enum(POSES).optional(), ayah: Ayah.optional(), sources})
export const Question = z
  .strictObject({id, prompt: text, options: z.array(text).min(2).max(4), answer: z.number().int().min(0), explain: text, sources})
  .refine(q => q.answer < q.options.length, {message: 'верный ответ вне вариантов', path: ['answer']})
export const Review = z.strictObject({by: text, date: z.iso.date(), hash: z.string().regex(/^[0-9a-f]{64}$/)}).nullable()

export const Lesson = z.strictObject({
  id, stage: z.enum(STAGES), order: z.number().int().positive(), title: text, minutes: z.number().int().min(3).max(5),
  madhhab: z.literal('hanafi'), lang, cards: z.array(Card).min(4).max(8), questions: z.array(Question).min(3).max(5), review: Review,
})
export const StageTest = z.strictObject({id, stage: z.enum(STAGES), questions: z.array(Question).length(10), review: Review})
export const PrayerStep = z.strictObject({
  id, rakat: z.number().int().min(1).max(4), title: text, pose: z.enum(POSES), arabic: text, translit: text, translation: text, repeat: z.number().int().min(1),
  note: text, bySex: BySex.optional(), audioId: id.optional(), sources,
})
export const PrayerGuide = z.strictObject({id: z.enum(PRAYERS), title: text, rakats: z.number().int().min(1).max(4), steps: z.array(PrayerStep).min(1), review: Review})
/** Часть статьи. steps: действия по порядку, points: перечень, где порядок не важен. */
const Part = z.strictObject({
  title: text, body: text, steps: z.array(text).min(2).optional(), points: z.array(text).min(2).optional(), after: text.optional(),
  assetId: id.optional(), pose: z.enum(POSES).optional(), sources,
})
/** Главное доказательство, показанное целиком: аят, хадис или оба. text хадиса: наш перевод слов из quote. note: пояснение нашими словами. */
const Proof = z
  .strictObject({ayah: Ayah.optional(), hadith: z.strictObject({text, collection: text, number: text, quote: text}).optional(), note: text.optional()})
  .refine(p => p.ayah || p.hadith, {message: 'нужен аят или хадис'})
/** В чём мазхабы расходятся. Первым стоит ханафитский: по нему написана вся статья. */
const View = z
  .strictObject({topic: text, says: z.array(z.strictObject({schools: z.array(z.enum(SCHOOLS)).min(1), text})).min(2), sources})
  .refine(v => v.says[0]!.schools.includes('hanafi'), {message: 'первым должен стоять ханафитский мазхаб', path: ['says']})
  .refine(v => { const all = v.says.flatMap(s => s.schools); return new Set(all).size === all.length }, {message: 'мазхаб назван дважды', path: ['says']})
/** id: адрес страницы. also: слова, по которым статью ищут. lead: короткий ответ, его же покажет поисковик. */
export const Article = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/), group: z.enum(GROUPS), order: z.number().int().positive(), title: text, also: z.array(text), lead: text.max(260),
  what: Part, how: Part, why: Part, proof: Proof, others: z.array(View).min(1).optional(),
  lessons: z.array(id).min(1), see: z.array(id), madhhab: z.literal('hanafi'), lang, review: Review,
})
/** Один вопрос, один ответ. short: ответ одной строкой, also: слова для поиска. Итог (можно, нарушает) есть только у ответов о посте. */
export const Answer = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/), group: z.enum(ANSWER_GROUPS), order: z.number().int().positive(), q: text, verdict: z.enum(VERDICTS).optional(), short: text.max(140), body: text, also: z.array(text),
  sources, madhhab: z.literal('hanafi'), lang, review: Review,
}).refine(a => onFast(a.group) === (a.verdict !== undefined), {path: ['verdict'], message: 'итог нужен ответам о посте и лишний у остальных'})
/** Место дуа на полке. repeat: сколько раз говорят здесь, when: повод, если на этой полке он свой. */
const DuaPlace = z.strictObject({group: z.enum(DUA_GROUPS), order: z.number().int().positive(), repeat: z.number().int().min(2).max(100).optional(), when: text.optional()})
/**
 * Дуа: слова на арабском, как их читать, что они значат и когда их говорят. Одно дуа может стоять на нескольких полках. also: слова для поиска.
 * Если первым источником назван Коран, все строки взяты из него и сверяются с аятами.
 */
export const Dua = z.strictObject({
  id, title: text, when: text, also: z.array(text).optional(), arabic: text, translit: text, translation: text, note: text.optional(), sources, lang, review: Review,
  places: z.array(DuaPlace).min(1).refine(p => new Set(p.map(x => x.group)).size === p.length, {message: 'полка названа дважды'}),
})
const whole = z.number().int().positive()
const rising = (rows: [number, unknown][]) => rows.every(([n], i) => !i || n > rows[i - 1]![0])
/** Правила закята: по ним считает страница. nisab: граммы, проба для нисаба в деньгах и какую часть отдают. herd: сколько отдают со скота на пастбище. */
export const Zakat = z.strictObject({
  id, madhhab: z.literal('hanafi'), lang, review: Review,
  nisab: z.strictObject({gold: whole, silver: whole, fineness: whole.max(1000), part: whole, text, sources}),
  fields: z.array(z.strictObject({id: z.enum(ZAKAT_FIELDS), title: text, hint: text, sources})).refine(f => f.map(x => x.id).join() === ZAKAT_FIELDS.join(), {message: 'нужны все строки расчёта по порядку'}),
  skip: z.strictObject({title: text, points: z.array(text).min(2), sources}),
  year: z.strictObject({text, sources}),
  herd: z.strictObject({
    text, horses: text, pay: text, sources,
    /** С какого числа голов сколько отдают, step: дальше ещё одна за каждые столько голов. */
    sheep: z.strictObject({name: text, note: text, rows: z.array(z.tuple([whole, whole])).min(1).refine(rising, {message: 'числа идут по возрастанию'}), step: whole}),
    /** За каждые one голов одно животное, за каждые two другое, постарше. */
    cattle: z.strictObject({names: z.tuple([text, text]), note: text, one: whole, two: whole}),
    /** last: где кончается таблица, over: что сказать дальше. */
    camels: z.strictObject({rows: z.array(z.tuple([whole, text])).min(1).refine(rising, {message: 'числа идут по возрастанию'}), last: whole, over: text}),
  }),
  give: z.strictObject({yes: z.array(text).min(2), no: z.array(text).min(2), how: z.array(text).min(2), sources}),
})
/**
 * Заучивание: как суру читают русскими буквами, по одной записи на каждое арабское слово. «-» в конце: слитно со следующим, «‿»: слитно и без дефиса.
 * Сам арабский текст и перевод берутся из раздела «Коран». lesson: урок, где эта сура уже была. tips: короткие советы.
 */
export const Learn = z.strictObject({
  id, lang, review: Review,
  tips: z.array(z.strictObject({title: text, text, sources})).min(1),
  suras: z.array(z.strictObject({n: z.number().int().min(1).max(114), lesson: id.optional(), words: z.array(z.array(text).min(1)).min(1)})).min(1).refine(s => new Set(s.map(x => x.n)).size === s.length, {message: 'сура названа дважды'}),
})
/**
 * Слова намаза наизусть. Здесь только деление на строки: words русскими буквами, по записи на каждое арабское слово, sense: перевод строки.
 * Сами слова, чтение и перевод берутся из «Намаза по шагам» (guide, step) или из «Дуа и зикра» (dua) и обязаны совпасть с ними.
 * Если в переводе другой порядок слов, соседние строки делят один перевод. lessons: уроки, после которых сюда зовут.
 */
const parts = z.array(z.strictObject({words: z.array(text).min(1), sense: text})).min(1), word = z.string().regex(WORD)
export const Words = z.strictObject({
  id, lang, review: Review, lessons: z.array(id),
  items: z.array(z.union([z.strictObject({id: word, guide: z.enum(PRAYERS), step: id, parts}), z.strictObject({id: word, dua: id, parts})])).min(1).refine(w => new Set(w.map(x => x.id)).size === w.length, {message: 'номер назван дважды'}),
})
export const Asset = z.strictObject({id, kind: z.enum(['art', 'audio']), file: text, review: Review})
/** awaiting: имам ещё не подтвердил книгу. Тексты с такой книгой видны только в закрытом показе. */
export const Book = z.strictObject({id, title: text, status: z.enum(['approved', 'awaiting']), url: z.url().optional()})

export type Source = z.infer<typeof Source>
export type BySex = z.infer<typeof BySex>
export type Card = z.infer<typeof Card>
export type Question = z.infer<typeof Question>
export type Review = z.infer<typeof Review>
export {STAGES, type Stage} from './stages'
/** Рисунки карточки: свой и оба варианта позы. */
export const cardArt = (c: Pick<Card, 'assetId' | 'pose'>) => [...(c.assetId ? [c.assetId] : []), ...(c.pose ? poseArt(c.pose) : [])]
export const poseArt = (pose: PoseId) => [`pose-${pose}-male`, `pose-${pose}-female`]
export type PoseId = (typeof POSES)[number]
export type PrayerId = (typeof PRAYERS)[number]
export type Sex = 'male' | 'female'
export type Lesson = z.infer<typeof Lesson>
export type StageTest = z.infer<typeof StageTest>
export type PrayerStep = z.infer<typeof PrayerStep>
export type PrayerGuide = z.infer<typeof PrayerGuide>
export type Asset = z.infer<typeof Asset>
export type Article = z.infer<typeof Article>
export type ArticlePart = z.infer<typeof Part>
export type ArticleView = z.infer<typeof View>
export type Answer = z.infer<typeof Answer>
export type FastAnswer = Answer & {group: (typeof FAST_GROUPS)[number]; verdict: Verdict}
/** Ответы о посте: для «Рамадана» и листа имаму. */
export const aboutFast = <A extends Answer>(all: A[]) => all.filter((a): a is A & FastAnswer => onFast(a.group))
export type Dua = z.infer<typeof Dua>
export type Zakat = z.infer<typeof Zakat>
export type Learn = z.infer<typeof Learn>
export type Words = z.infer<typeof Words>
/** Тексты, на которых стоят слова намаза. Правка любого из них снимает и эту отметку. */
export const wordsBasis = (w: Pick<Words, 'items'>) => [...new Set(w.items.map(x => ('guide' in x ? x.guide : x.dua)))]
export const zakatParts = (z: Pick<Zakat, 'nisab' | 'fields' | 'skip' | 'year' | 'herd' | 'give'>): {sources: Source[]}[] => [z.nisab, ...z.fields, z.skip, z.year, z.herd, z.give]
export type DuaGroup = (typeof DUA_GROUPS)[number]
export type Verdict = (typeof VERDICTS)[number]
export type Group = (typeof GROUPS)[number]
export type School = (typeof SCHOOLS)[number]
/** Все источники статьи: сначала доказательство, потом остальные по порядку частей. */
export const articleSources = (a: Pick<Article, 'proof' | 'what' | 'how' | 'why' | 'others'>): Source[] => [
  ...(a.proof.ayah ? [{kind: 'quran' as const, sura: a.proof.ayah.sura, aya: a.proof.ayah.aya}] : []),
  ...(a.proof.hadith ? [{kind: 'hadith' as const, collection: a.proof.hadith.collection, number: a.proof.hadith.number, quote: a.proof.hadith.quote}] : []),
  ...[a.what, a.how, a.why, ...(a.others ?? [])].flatMap(p => p.sources),
]
export type Book = z.infer<typeof Book>
