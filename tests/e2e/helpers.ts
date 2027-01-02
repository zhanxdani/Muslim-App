import type {Page} from '@playwright/test'

/** Прогресс, который лежит на телефоне до открытия страницы. */
export const seed = (page: Page, p: object) =>
  page.addInitScript(p => { if (!localStorage.getItem('put.v1')) localStorage.setItem('put.v1', JSON.stringify({met: true, ...p})) }, p)
export const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('put.v1') ?? '{}'))
export const LOOKS = ['playful', 'calm'] as const
/** Браузер предлагает поставить сайт, как это делает Chrome на Android. Ответ человека: put.says, по умолчанию согласие. */
export const OFFER = `(() => { const e = new Event('beforeinstallprompt', {cancelable: true}); e.prompt = async () => { window.putShown = (window.putShown || 0) + 1 }; e.userChoice = Promise.resolve({outcome: window.putSays || 'accepted'}); dispatchEvent(e) })()`
