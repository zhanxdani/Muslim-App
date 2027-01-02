/** Все объёмные модели сайта. Порядок такой же, как на странице «Вблизи». */
export const MODELS = ['kaaba', 'mosque', 'rehal', 'lantern', 'moon'] as const
export type ModelName = (typeof MODELS)[number]
/** К каким статьям энциклопедии какая модель подходит. */
export const MODEL_OF: Record<string, ModelName> = {hadzh: 'kaaba', kibla: 'kaaba', dzhuma: 'mosque', 'chto-takoe-koran': 'rehal', post: 'lantern'}
/** Куда ведёт подпись под моделью на странице «Вблизи»: статья или раздел. */
export const MORE: Record<ModelName, {article: string} | {page: 'koran' | 'ramadan'}> = {kaaba: {article: 'hadzh'}, mosque: {article: 'dzhuma'}, rehal: {page: 'koran'}, lantern: {article: 'post'}, moon: {page: 'ramadan'}}
/** Модели, которые имам уже посмотрел. Пока модели здесь нет, в открытой сборке её не видно: на её месте плоский рисунок или ничего. Список пополняет человек после ответа имама. */
export const CHECKED: readonly ModelName[] = []
/** Фигуру, которая показывает позы намаза, имам ещё не посмотрел: в открытой сборке вместо неё плоские рисунки. Меняет человек после ответа имама. */
export const FIGURE_CHECKED = false
export const figureShown = (mode: 'preview' | 'public') => mode !== 'public' || FIGURE_CHECKED
/** Какие модели показывает эта сборка. */
export const shown = (mode: 'preview' | 'public'): ModelName[] => MODELS.filter(m => mode !== 'public' || CHECKED.includes(m))
export const isModel = (s: string): s is ModelName => (MODELS as readonly string[]).includes(s)
