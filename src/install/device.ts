/** iPhone, Android или компьютер и то, через что открыт сайт. inside: окно внутри Telegram, Instagram и подобных, из него поставить сайт нельзя. */
export type Device = {os: 'ios' | 'android' | 'desktop'; via: 'safari' | 'chrome' | 'yandex' | 'other' | 'inside'}

/** Программы, которые открывают ссылки у себя и говорят об этом в имени браузера. */
const INSIDE = /Instagram|FBAN|FBAV|FB_IAB|Barcelona|Twitter|musical_ly|TikTok|BytedanceWebview|Snapchat|WhatsApp|Line\/|VKAndroidApp|vkclient|LinkedInApp|; wv\)/i
const OTHER = /CriOS|FxiOS|EdgiOS|EdgA|OPR\/|OPT\/|OPiOS|SamsungBrowser|Firefox|DuckDuckGo|MiuiBrowser|HuaweiBrowser|HeyTapBrowser|VivoBrowser|UCBrowser|Brave/i

/** telegram: на странице есть метка Telegram, в имени браузера он себя не называет. */
export function deviceOf({ua, touch, telegram}: {ua: string; touch: number; telegram: boolean}): Device {
  const os = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'desktop'
  // обычный браузер на iPhone всегда дописывает Safari, безымянное окно нет
  if (os !== 'desktop' && (telegram || INSIDE.test(ua) || (os === 'ios' && !/Safari\//.test(ua)))) return {os, via: 'inside'}
  if (/YaBrowser/.test(ua)) return {os, via: os === 'android' ? 'yandex' : 'other'}
  if (OTHER.test(ua)) return {os, via: 'other'}
  return {os, via: /Chrome\//.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other'}
}
/** Звать ли поставить приложение с главной. Один раз, на телефоне и только тому, кто уже начал учиться. busy: на главной сейчас другой вопрос. */
export const offer = ({device, app, asked, busy, begun}: {device: Device | null; app: boolean; asked: boolean; busy: boolean; begun: boolean}) =>
  !!device && device.os !== 'desktop' && !app && !asked && !busy && begun
