import {describe, expect, it} from 'vitest'
import {wayOf} from '../../src/ui/way'

describe('куда едет экран', () => {
  it('вкладки едут в сторону нажатой', () => {
    expect(wayOf('/', '/koran/')).toBe('right')
    expect(wayOf('/profil/', '/namaz/')).toBe('left')
    expect(wayOf('/put/', '/')).toBe('left')
    expect(wayOf('/', '/put/')).toBe('right')
    expect(wayOf('/put/', '/namaz/')).toBe('right')
  })
  it('«Время намаза» лежит внутри «Сегодня», а «Рамадан» внутри него', () => {
    expect(wayOf('/', '/vremya/')).toBe('right')
    expect(wayOf('/vremya/', '/')).toBe('left')
    expect(wayOf('/vremya/', '/ramadan/')).toBe('right')
    expect(wayOf('/ramadan/', '/')).toBe('left')
    expect(wayOf('/ramadan/', '/koran/')).toBe('right')
  })
  it('урок, намаз и сура раскрываются из точки нажатия и сворачиваются обратно', () => {
    expect(wayOf('/', '/urok/purity-02/')).toBe('in')
    expect(wayOf('/namaz/', '/namaz/fajr/#r1-fatiha')).toBe('in')
    expect(wayOf('/koran/', '/koran/sura/?s=2&a=255')).toBe('in')
    expect(wayOf('/', '/stupen/faith/proverka/')).toBe('in')
    expect(wayOf('/put/', '/urok/purity-02/')).toBe('in')
    expect(wayOf('/urok/purity-02/', '/')).toBe('out')
    expect(wayOf('/urok/purity-02/', '/put/')).toBe('out')
    expect(wayOf('/namaz/fajr/', '/namaz/')).toBe('out')
  })
  it('вглубь раздела вправо, назад к разделу влево', () => {
    expect(wayOf('/enciklopediya/', '/enciklopediya/omovenie/')).toBe('right')
    expect(wayOf('/enciklopediya/omovenie/', '/enciklopediya/')).toBe('left')
    expect(wayOf('/enciklopediya/omovenie/', '/enciklopediya/azan/')).toBe('right')
    expect(wayOf('/', '/ramadan/')).toBe('right')
    expect(wayOf('/ramadan/', '/vremya/')).toBe('left')
  })
  it('«Дуа и зикр» лежит внутри «Намаза», слова открываются без меню', () => {
    expect(wayOf('/namaz/', '/dua/')).toBe('right')
    expect(wayOf('/dua/', '/namaz/')).toBe('left')
    expect(wayOf('/', '/dua/')).toBe('right')
    expect(wayOf('/dua/', '/dua/morning/#dua-utro')).toBe('in')
    expect(wayOf('/dua/chetki/', '/dua/')).toBe('out')
    expect(wayOf('/namaz/fajr/', '/dua/after/')).toBe('right')
  })
  it('«Кибла» лежит внутри «Намаза»', () => {
    expect(wayOf('/namaz/', '/kibla/')).toBe('right')
    expect(wayOf('/kibla/', '/namaz/')).toBe('left')
    expect(wayOf('/vremya/', '/kibla/')).toBe('right')
    expect(wayOf('/kibla/', '/vremya/')).toBe('left')
    expect(wayOf('/', '/kibla/')).toBe('right')
  })
  it('«Закят» лежит внутри «Статей»', () => {
    expect(wayOf('/enciklopediya/', '/zakyat/')).toBe('right')
    expect(wayOf('/enciklopediya/', '/vblizi/')).toBe('right')
    expect(wayOf('/vblizi/', '/enciklopediya/')).toBe('left')
    expect(wayOf('/', '/vblizi/')).toBe('right')
    expect(wayOf('/zakyat/', '/enciklopediya/')).toBe('left')
    expect(wayOf('/', '/zakyat/')).toBe('right')
    expect(wayOf('/profil/', '/zakyat/')).toBe('left')
  })
  it('из урока в аят едет вправо, обратно влево', () => {
    expect(wayOf('/urok/faith-01/', '/koran/sura/?s=2&iz=urok/faith-01')).toBe('right')
    expect(wayOf('/koran/sura/', '/urok/faith-01/')).toBe('left')
    expect(wayOf('/koran/sura/', '/koran/sura/?s=3')).toBe('right')
  })
  it('без косой черты в конце и на том же адресе работает так же', () => {
    expect(wayOf('/namaz', '/koran')).toBe('right')
    expect(wayOf('/koran/', '/koran/')).toBe('right')
  })
})
