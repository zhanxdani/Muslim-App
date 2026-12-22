import {expect, test} from 'vitest'
import {siteMode} from '@/config'
test('опечатка в SITE_MODE останавливает сборку, а не выпускает черновики', () => {
  expect([undefined, '', 'preview', 'public'].map(siteMode)).toEqual(['preview', 'preview', 'preview', 'public'])
  for (const x of ['Public', 'publik', 'production']) expect(() => siteMode(x)).toThrow(/SITE_MODE/)
})
