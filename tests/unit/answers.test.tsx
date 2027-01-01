// @vitest-environment jsdom
import {cleanup, render, screen} from '@testing-library/react'
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {afterEach, expect, test} from 'vitest'
import {approve} from '@/content/approve'
import {loadContent} from '@/content/load'
import {aboutFast, Answer, Dua, Source} from '@/content/schema'
import {Sources} from '@/ui/Sources'
import {answer, contentDir, dua, fatwa} from './fixtures'

afterEach(cleanup)
const files = {'answers/food/01.json': answer(), 'duas/01.json': dua()}

test('ответ без источника, с незнакомым итогом или слишком длинной строкой не принимается', () => {
  expect(Answer.parse(answer()).verdict).toBe('ok')
  expect(Answer.parse({...answer(), verdict: 'later'}).verdict).toBe('later')
  expect(() => Answer.parse({...answer(), sources: []})).toThrow()
  expect(() => Answer.parse({...answer(), verdict: 'наверное'})).toThrow()
  expect(() => Answer.parse({...answer(), short: 'а'.repeat(141)})).toThrow()
  expect(() => Dua.parse({...dua(), arabic: ''})).toThrow()
})
test('ответы о кибле и закяте идут без итога, ответ о посте без итога не принимается', () => {
  const {verdict: _, ...bare} = answer()
  expect(Answer.parse({...bare, group: 'qibla'}).verdict).toBeUndefined()
  expect(Answer.parse({...bare, group: 'zakat'}).verdict).toBeUndefined()
  expect(() => Answer.parse({...answer(), group: 'qibla'})).toThrow()
  expect(() => Answer.parse({...answer(), group: 'zakat'})).toThrow()
  expect(() => Answer.parse(bare)).toThrow()
})
test('ответы о кибле не попадают в «Рамадан», а стоят после ответов о посте', () => {
  const {verdict: _, ...bare} = answer(), all = loadContent('preview', contentDir({'answers/qibla/01.json': {...bare, id: 'kibla-tochnost', group: 'qibla'}, 'answers/food/01.json': answer()})).answers
  expect(all.map(a => a.id)).toEqual(['post-zabyl', 'kibla-tochnost'])
  const real = loadContent('preview').answers
  expect(aboutFast(real).every(a => a.id.startsWith('post-') && a.verdict)).toBe(true)
  const about = (group: string) => real.filter(a => a.group === group)
  expect(aboutFast(real).length + about('qibla').length + about('zakat').length).toBe(real.length)
  for (const group of ['qibla', 'zakat']) expect(about(group).map(a => a.order), group).toEqual(about(group).map((_, i) => i + 1))
  expect([about('qibla').length, about('zakat').length]).toEqual([9, 18])
})
test('ответ муфтията берётся только с сайтов муфтията', () => {
  const at = (url: string) => Source.safeParse({...fatwa, url}).success
  expect(['https://www.muftyat.kz/ru/qa/1/', 'https://ramazan.muftyat.kz/ru/1/', 'https://fatua.kz/kk/qa/1', 'https://www.fatua.kz/kk/1', 'https://zeket.online/zeket', 'https://www.muftiyat.kz/kk/1/'].map(at)).toEqual([true, true, true, true, true, true])
  expect(['https://muftyat.kz.example.com/', 'https://example.com/muftyat.kz/', 'http://www.muftyat.kz/ru/', 'javascript:alert(1)', 'https://zeket.online.example.com/', 'https://zeket-online.kz/'].map(at)).toEqual([false, false, false, false, false, false])
})
test('ответы и дуа до проверки имамом видны только в закрытом показе', () => {
  const root = contentDir(files), open = () => { const c = loadContent('public', root); return [...c.answers, ...c.duas].map(x => x.id) }
  expect(loadContent('preview', root)).toMatchObject({answers: [{id: 'post-zabyl', approved: false}], duas: [{id: 'dua-iftar', approved: false}]})
  expect(open()).toEqual([])
  approve(root, 'post-zabyl', 'Имам', '2027-01-10')
  expect(open()).toEqual(['post-zabyl'])
  approve(root, 'dua-iftar', 'Имам', '2027-01-10')
  expect(open()).toEqual(['post-zabyl', 'dua-iftar'])
  const file = join(root, 'answers/food/01.json')
  writeFileSync(file, readFileSync(file, 'utf8').replace('Пост продолжается', 'Пост нарушен'))
  expect(open()).toEqual(['dua-iftar'])
})
test('ответ муфтията стоит последним, открывается по ссылке и не повторяется', () => {
  render(<Sources items={[fatwa, {...fatwa, quote: 'другое место'}, {kind: 'quran', sura: 2, aya: '187'}] as Source[]} books={[]} />)
  expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['Коран, 2:187', 'Муфтият Казахстана: «Вопросы о посте»'])
  expect(screen.getByRole('link').getAttribute('href')).toBe(fatwa.url)
})
test('видно, какой страны муфтият', () => {
  render(<Sources items={[{kind: 'fatwa', title: 'Зекеттин нисабы', url: 'https://muftiyat.kg/kg/news/koom/zekettin-nisaby-zhana-beriluu-tartibi/'}]} books={[]} />)
  expect(screen.getByRole('link').textContent).toBe('Муфтият Кыргызстана: «Зекеттин нисабы»')
})
