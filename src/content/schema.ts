import {z} from 'zod'
import {STAGES} from './stages'

export const POSES = ['takbir', 'qiyam', 'ruku', 'qawma', 'sujud', 'jalsa', 'qada', 'salam'] as const
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'] as const

const text = z.string().trim().min(1)
const id = z.string().regex(/^[a-zа-яё0-9-]+$/)

/** quote: слова книги или хадиса на арабском. По ним сверяет имам, читатель видит только страницу или номер. */
export const Source = z.discriminatedUnion('kind', [
  z.strictObject({kind: z.literal('quran'), sura: z.number().int().min(1).max(114), aya: z.string().regex(/^\d+(-\d+)?$/)}),
  z.strictObject({kind: z.literal('hadith'), collection: text, number: text, quote: text.optional()}),
  z.strictObject({kind: z.literal('book'), bookId: id, page: text, quote: text.optional()}),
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
  madhhab: z.literal('hanafi'), lang: z.literal('ru'), cards: z.array(Card).min(4).max(8), questions: z.array(Question).min(3).max(5), review: Review,
})
export const StageTest = z.strictObject({id, stage: z.enum(STAGES), questions: z.array(Question).length(10), review: Review})
export const PrayerStep = z.strictObject({
  id, rakat: z.number().int().min(1).max(4), title: text, pose: z.enum(POSES), arabic: text, translit: text, translation: text, repeat: z.number().int().min(1),
  note: text, bySex: BySex.optional(), audioId: id.optional(), sources,
})
export const PrayerGuide = z.strictObject({id: z.enum(PRAYERS), title: text, rakats: z.number().int().min(1).max(4), steps: z.array(PrayerStep).min(1), review: Review})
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
export type Book = z.infer<typeof Book>
