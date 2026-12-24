import {expect, test} from 'vitest'
import {findArticles} from '@/wiki/search'

const all = [
  {id: 'namaz', title: 'Намаз', also: ['молитва', 'салят'], lead: 'Пять раз в день'},
  {id: 'omovenie', title: 'Омовение', also: ['дәрет', 'вода', 'вуду'], lead: 'Мытьё перед намазом'},
  {id: 'narushaet', title: 'Что нарушает омовение', also: ['кровь', 'сон'], lead: 'Список из книги'},
  {id: 'post', title: 'Пост в Рамадан', also: ['ораза'], lead: 'Не есть и не пить днём'},
]
const ids = (q: string) => findArticles(q, all).map(a => a.id)

test('пустой запрос показывает всё, а незнакомое слово ничего', () => {
  expect(ids('')).toEqual(all.map(a => a.id))
  expect(ids('велосипед')).toEqual([])
})
test('слово находится в любом падеже', () => {
  expect(ids('омовения')).toEqual(['omovenie', 'narushaet'])
  expect(ids('кровью')).toEqual(['narushaet'])
  expect(ids('водой')).toEqual(['omovenie'])
  expect(ids('постом')).toEqual(['post'])
})
test('название важнее, чем слово в кратком ответе', () => {
  expect(ids('намаз')).toEqual(['namaz', 'omovenie'])
})
test('вопрос целиком тоже понятен: служебные слова не мешают', () => {
  expect(ids('что такое намаз?')).toEqual(['namaz', 'omovenie'])
  expect(ids('нарушает ли кровь омовение')).toEqual(['narushaet'])
})
test('казахские и киргизские слова пишут и русскими буквами', () => {
  expect(ids('дәрет')).toEqual(['omovenie'])
  expect(ids('дарет')).toEqual(['omovenie'])
})
test('начало слова находит статью, пока человек ещё печатает', () => {
  expect(ids('омов')).toEqual(['omovenie', 'narushaet'])
  expect(ids('раам')).toEqual(['post'])
})
test('запрос из одних знаков ничего не находит, а не показывает всё подряд', () => {
  for (const q of ['?', '...', 'ь', '🙂', '漢字']) expect(ids(q), q).toEqual([])
  expect(ids('ь намаз')).toEqual(['namaz', 'omovenie'])
})
