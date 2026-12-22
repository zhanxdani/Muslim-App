import type {Page} from '@playwright/test'

/** Прогресс, который лежит на телефоне до открытия страницы. */
export const seed = (page: Page, p: object) =>
  page.addInitScript(p => { if (!localStorage.getItem('put.v1')) localStorage.setItem('put.v1', JSON.stringify({met: true, ...p})) }, p)
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('put.v1') ?? '{}'))
export const LOOKS = ['playful', 'calm'] as const
