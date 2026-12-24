import {existsSync} from 'node:fs'
import {expect, test} from 'vitest'
import {loadContent} from '@/content/load'
import {backTo} from '@/quran/place'
import {around, articlesOf, TOOLS} from '@/wiki/links'
import {article} from './fixtures'

const lessons = [{id: 'purity-02', title: 'Четыре действия'}]

test('рядом со статьёй только то, что есть в этой сборке', () => {
  const a = {...article(), id: 'omovenie', lessons: ['purity-02', 'purity-09'], see: ['gusl', 'kibla']}
  expect(around(a, {lessons, articles: [a, {...article(), id: 'gusl', title: 'Гусль'}], guides: []})).toMatchObject({lessons, see: [{id: 'gusl', title: 'Гусль'}]})
})
test('в конце урока названы статьи, написанные по нему', () => {
  const all = [{...article(), id: 'a', title: 'А', lessons: ['purity-01', 'purity-02']}, {...article(), id: 'b', title: 'Б', lessons: ['purity-01']}]
  expect(articlesOf('purity-02', all)).toEqual([{id: 'a', title: 'А'}])
})
test('ссылка на намаз по шагам есть, только если сам намаз открыт', () => {
  const a = {...article(), id: 'fatiha'}
  expect(around(a, {lessons, articles: [], guides: []}).tools).toEqual([])
  expect(around(a, {lessons, articles: [], guides: [{id: 'fajr'}]}).tools).toHaveLength(1)
})
test('инструменты указаны у существующих статей и ведут на существующие экраны', () => {
  const {articles, guides} = loadContent('preview')
  for (const [id, {href}] of Object.entries(TOOLS)) {
    expect(articles.some(a => a.id === id), id).toBe(true)
    const [, folder, name, hash] = /^\/([a-z]+)\/(?:([a-z]+)\/)?(?:#(.+))?$/.exec(href)!
    expect(existsSync(`src/app/${folder}/page.tsx`) || existsSync(`src/app/${folder}/[id]/page.tsx`), href).toBe(true)
    const guide = guides.find(g => g.id === name)
    if (name) expect(guide, href).toBeTruthy()
    if (hash) expect(guide!.steps.map(s => s.id), href).toContain(hash)
  }
})
test('после статей о посте предложен раздел «Рамадан»', () => {
  for (const id of ['post', 'vospolnenie-posta', 'noch-kadyr', 'taravih', 'oraza-ayt']) expect(around({...article(), id}, {lessons, articles: [], guides: []}).tools).toEqual([{href: '/ramadan/', label: 'Открыть раздел «Рамадан»'}])
})
test('после статей о дуа и зикре предложен раздел со словами', () => {
  for (const id of ['dua', 'zikr']) expect(around({...article(), id}, {lessons, articles: [], guides: []}).tools).toEqual([{href: '/dua/', label: 'Открыть раздел «Дуа и зикр»'}])
})
test('после статьи о закяте предложен расчёт, если его правила открыты в этой сборке', () => {
  const near = (zakat: boolean) => around({...article(), id: 'zakyat'}, {lessons, articles: [], guides: [], zakat}).tools
  expect(near(true)).toEqual([{href: '/zakyat/', label: 'Посчитать закят'}])
  expect(near(false)).toEqual([])
})
test('из суры можно вернуться в статью', () => {
  expect(backTo('enciklopediya/omovenie')).toBe('/enciklopediya/omovenie/')
  expect(backTo('ramadan')).toBe('/ramadan/')
  expect(backTo('zakyat')).toBe('/zakyat/')
  expect(['ramadan/x', '/ramadan', 'ramadan//example.com', 'profil'].map(backTo)).toEqual([null, null, null, null])
})
