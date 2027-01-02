import type {LessonLink} from '@/ui/Today'
import type {Lesson} from './schema'

/** Что об уроке знают «Сегодня» и «Путь»: самого текста урока там нет. */
export const lessonLinks = (lessons: Lesson[]): LessonLink[] => lessons.map(({id, stage, title, minutes, cards, questions}) => ({id, stage, title, minutes, steps: cards.length + questions.length}))
