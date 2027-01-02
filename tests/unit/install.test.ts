import {expect, test} from 'vitest'
import {deviceOf, offer} from '@/install/device'
import {bootFor} from '@/progress/boot'
import {wayOf} from '@/ui/way'

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
const DROID = 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) '
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15'

test.each([
  ['Safari', IOS + 'Version/26.3 Mobile/15E148 Safari/604.1', 'ios', 'safari'],
  ['Chrome на iPhone', IOS + 'CriOS/143.0.0.0 Mobile/15E148 Safari/604.1', 'ios', 'other'],
  ['Яндекс на iPhone', IOS + 'Version/18.0 YaBrowser/25.10.0.0 Mobile/15E148 Safari/604.1', 'ios', 'other'],
  ['Instagram на iPhone', IOS + 'Mobile/20G81 Instagram 327.1.6.30.88 (iPhone11,2; iOS 16_6_1; ru_RU; ru; scale=3.00; 1125x2436; 588348860)', 'ios', 'inside'],
  ['Facebook на iPhone', IOS + 'Mobile/15E148 [FBAN/FBIOS;FBAV/453.1.0.40.112;FBDV/iPhone11,2;FBLC/ru]', 'ios', 'inside'],
  ['безымянное окно на iPhone', IOS + 'Mobile/15E148', 'ios', 'inside'],
  ['Chrome на Android', DROID + 'Chrome/143.0.0.0 Mobile Safari/537.36', 'android', 'chrome'],
  ['Samsung', DROID + 'SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36', 'android', 'other'],
  ['Яндекс на Android', DROID + 'Chrome/140.0.0.0 YaBrowser/25.10.0.0 Mobile Safari/537.36', 'android', 'yandex'],
  ['Opera на Android', DROID + 'Chrome/140.0.0.0 Mobile Safari/537.36 OPR/92.0.0.0', 'android', 'other'],
  ['Firefox на Android', 'Mozilla/5.0 (Android 14; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0', 'android', 'other'],
  ['окно внутри программы на Android', DROID.replace('SM-A155F', 'SM-A155F; wv') + 'Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36', 'android', 'inside'],
  ['Mac', MAC, 'desktop', 'safari'],
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', 'desktop', 'chrome'],
])('узнаём: %s', (_, ua, os, via) => { expect(deviceOf({ua, touch: os === 'desktop' ? 0 : 5, telegram: false})).toEqual({os, via}) })
test('iPad называет себя компьютером, но у него есть экран для пальцев', () => {
  expect(deviceOf({ua: MAC, touch: 5, telegram: false})).toEqual({os: 'ios', via: 'safari'})
})
test('Telegram ничем себя не выдаёт, кроме своей метки на странице', () => {
  expect(deviceOf({ua: IOS + 'Version/26.3 Mobile/15E148 Safari/604.1', touch: 5, telegram: true}).via).toBe('inside')
  expect(deviceOf({ua: DROID + 'Chrome/143.0.0.0 Mobile Safari/537.36', touch: 5, telegram: true}).via).toBe('inside')
})

const phone = {os: 'android', via: 'chrome'} as const
const fit = {device: phone, app: false, asked: false, busy: false, begun: true}
test('карточка на главной: телефон, первый урок позади, ещё не спрашивали', () => {
  expect(offer(fit)).toBe(true)
  expect(offer({...fit, device: {os: 'ios', via: 'inside'}})).toBe(true)
})
test.each([
  ['на компьютере', {device: {os: 'desktop', via: 'chrome'} as const}], ['уже в приложении', {app: true}], ['уже ответили', {asked: true}],
  ['сейчас спрашивают город', {busy: true}], ['человек только пришёл', {begun: false}], ['телефон ещё не узнан', {device: null}],
])('карточки нет: %s', (_, change) => { expect(offer({...fit, ...change})).toBe(false) })

test('страница установки живёт внутри профиля', () => {
  expect(wayOf('/profil/', '/ustanovka/')).toBe('right')
  expect(wayOf('/ustanovka/', '/profil/')).toBe('left')
  expect(wayOf('/ustanovka/', '/koran/')).toBe('left')
})

/** Сценарий первой отрисовки: слушает раньше программы, потому что браузер предлагает установку один раз и сразу. */
function early(own: {standalone?: boolean; matches?: boolean}) {
  const dataset: Record<string, string> = {}, heard: Record<string, (e: unknown) => void> = {}, sent: string[] = []
  const window: Record<string, unknown> = {addEventListener: (k: string, f: (e: unknown) => void) => { heard[k] = f }, dispatchEvent: (e: Event) => { sent.push(e.type) }, matchMedia: () => ({matches: !!own.matches}), navigator: {standalone: own.standalone}}
  new Function('location', 'localStorage', 'document', 'window', bootFor('ru'))({pathname: '/', search: '', hash: '', replace() {}}, {getItem: () => null}, {documentElement: {dataset, style: {setProperty() {}}}}, window)
  return {dataset, heard, sent, window}
}
test('предложение браузера поставить сайт не теряется до загрузки программы', () => {
  const {heard, window, sent} = early({}), e = {stopped: false, preventDefault() { this.stopped = true }}
  heard.beforeinstallprompt!(e)
  expect(e.stopped).toBe(true)
  expect(window.putInstall).toBe(e)
  heard.appinstalled!({})
  expect(window.putInstall).toBe('done')
  expect(sent).toEqual(['put-install', 'put-install'])
})
test('открыто со значка: страница знает об этом до первой отрисовки', () => {
  expect(early({standalone: true}).dataset.app).toBe('')
  expect(early({matches: true}).dataset.app).toBe('')
  expect(early({}).dataset.app).toBeUndefined()
})
