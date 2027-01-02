import {existsSync, readFileSync} from 'node:fs'
import {afterEach, expect, test, vi} from 'vitest'

const load = async (lang?: 'ky') => { vi.resetModules(); if (lang) vi.stubEnv('SITE_LANG', lang); return (await import('@/app/manifest')).default() }
afterEach(() => { vi.unstubAllEnvs() })
/** Размер картинки из её собственных байтов. */
function size(file: string) {
  const b = readFileSync(`public${file}`)
  if (file.endsWith('.png')) return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`
  for (let i = 2; i < b.length;) { const mark = b[i + 1]!; if (mark >= 0xc0 && mark <= 0xc2) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`; i += 2 + b.readUInt16BE(i + 2) }
  throw new Error(file)
}
test.each([['ru', undefined, ''], ['ky', 'ky', '/ky']] as const)('приложение одно на оба языка, сборка %s', async (lang, env, base) => {
  const m = await load(env)
  // смена языка внутри приложения не должна выбрасывать в браузер
  expect(m).toMatchObject({id: '/', scope: '/', start_url: `${base}/`, lang, display: 'standalone'})
})
test.each([['ru', undefined, ''], ['ky', 'ky', '/ky']] as const)('быстрые входы со значка ведут на настоящие страницы, сборка %s', async (_, env, base) => {
  const {shortcuts = []} = await load(env)
  expect(shortcuts.map(s => s.url)).toEqual(['/vremya/', '/namaz/', '/koran/', '/dua/'].map(x => base + x))
  for (const s of shortcuts) {
    expect(existsSync(`src/app${s.url.slice(base.length)}page.tsx`), s.url).toBe(true)
    expect(s.name.trim().length, s.name).toBeGreaterThan(2)
    for (const i of s.icons!) expect(size(i.src.slice(base.length)), i.src).toBe(i.sizes)
  }
})
test.each([['ru', undefined, ''], ['ky', 'ky', '/ky']] as const)('картинки для окна установки на своём языке и нужных размеров, сборка %s', async (lang, env, base) => {
  const {screenshots = []} = await load(env)
  expect(screenshots.map(s => s.form_factor)).toEqual(['narrow', 'narrow', 'narrow', 'wide'])
  for (const s of screenshots) {
    expect(s.src).toContain(`/app-${lang}-`)
    expect(size(s.src.slice(base.length)), s.src).toBe(s.sizes)
    const [w, h] = s.sizes!.split('x').map(Number) as [number, number]
    // требования Chrome: от 320 до 3840 точек, длинная сторона не больше 2,3 короткой
    expect(Math.min(w, h)).toBeGreaterThanOrEqual(320); expect(Math.max(w, h) / Math.min(w, h)).toBeLessThanOrEqual(2.3)
    expect(s.label?.trim(), s.src).toBeTruthy()
  }
})
