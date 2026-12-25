import {BASE} from '@/i18n/lang'
import type {Ayah} from './blocks'

type Pack = Record<number, Ayah[]>
const got = new Map<number, Pack>()
/** Уже загруженная сура: открывается сразу, без ожидания. */
export const suraNow = (s: number, pack: number) => got.get(pack)?.[s]

/** Арабские буквы без своего шрифта другой высоты: ждём его, но не дольше секунды. */
const font = () => Promise.race([document.fonts?.load('500 2rem "Scheherazade New"', 'ٱللَّهِ'), new Promise(done => setTimeout(done, 1000))]).catch(() => {})

export async function loadSura(s: number, pack: number): Promise<Ayah[]> {
  if (!got.has(pack)) {
    const [r] = await Promise.all([fetch(`${BASE}/koran/text/${pack}.json`), font()])
    if (!r.ok) throw new Error(String(r.status))
    got.set(pack, await r.json() as Pack)
  }
  const ayahs = suraNow(s, pack)
  if (!ayahs) throw new Error(`Нет суры ${s}`)
  return ayahs
}
