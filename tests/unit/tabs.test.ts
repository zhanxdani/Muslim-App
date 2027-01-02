import {describe, expect, it} from 'vitest'
import {alone, tabOf} from '../../src/ui/tabs'

describe('какая вкладка горит', () => {
  it('у страниц внутри раздела горит сам раздел', () => {
    const where: [string, string][] = [['/', 'today'], ['/vremya/', 'today'], ['/ramadan/', 'today'], ['/put/', 'path'], ['/namaz/', 'prayer'], ['/namaz/pozy/', 'prayer'], ['/namaz/naizust/', 'prayer'], ['/dua/', 'prayer'], ['/kibla/', 'prayer'], ['/koran/', 'quran'], ['/koran/naizust/', 'quran'], ['/enciklopediya/', 'wiki'], ['/enciklopediya/omovenie/', 'wiki'], ['/zakyat/', 'wiki'], ['/vblizi/', 'wiki'], ['/profil/', 'profile'], ['/ustanovka/', 'profile']]
    for (const [url, tab] of where) expect(tabOf(url), url).toBe(tab)
  })
  it('на экране без меню и на несуществующей странице не горит ничего', () => {
    for (const url of ['/urok/purity-02/', '/namaz/fajr/', '/koran/sura/?s=2', '/dua/chetki/', '/start/', '/akkaunt/', '/_not-found', '/chego-net/']) expect(tabOf(url), url).toBeUndefined()
  })
})
describe('экран без меню', () => {
  it('занятия и чтение открываются без меню, разделы с ним', () => {
    for (const url of ['/urok/purity-02/', '/stupen/faith/proverka/', '/namaz/fajr/#r1-ruku', '/namaz/naizust/sana/', '/koran/sura/?s=2&a=255', '/koran/naizust/112/', '/dua/morning/#dua-utro', '/akkaunt/']) expect(alone(url), url).toBe(true)
    for (const url of ['/', '/put/', '/namaz/', '/namaz/pozy/', '/namaz/naizust/', '/koran/', '/koran/naizust/', '/enciklopediya/omovenie/', '/dua/', '/kibla/', '/ustanovka/']) expect(alone(url), url).toBe(false)
  })
})
