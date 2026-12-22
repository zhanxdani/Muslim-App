// Скачивает список населённых пунктов службы времени намаза в src/data/cities.kz.json
import {writeFileSync} from 'node:fs'

type Row = {id: number; title: string; lat: string; lng: string; timezone: string; region: string | null; district: string | null}
type Page = {count: number; results: Row[]}
async function page(n: number): Promise<Page> {
  for (let tries = 0; ; tries++) {
    const r = await fetch(`https://api.muftyat.kz/cities/?page=${n}`)
    if (r.ok) return (await r.json()) as Page
    if (tries === 3) throw new Error(`страница ${n}: ${r.status}`)
    await new Promise(f => setTimeout(f, 1000 * 2 ** tries))
  }
}
const first = await page(1), pages = Math.ceil(first.count / first.results.length), rows = [...first.results]
// по 4 запроса сразу, чтобы не нагружать службу
for (let n = 2; n <= pages; n += 4) rows.push(...(await Promise.all(Array.from({length: Math.min(4, pages - n + 1)}, (_, i) => page(n + i)))).flatMap(p => p.results))
const unique = [...new Map(rows.map(r => [r.id, r])).values()].sort((a, b) => a.id - b.id)
if (unique.length !== first.count) throw new Error(`получено ${unique.length} из ${first.count}`)
// координаты строками, ровно как в службе: с другими она отвечает «Not found»
const list = unique.map(r => [r.id, r.title.trim(), [r.district, r.region].filter(Boolean).join(', '), r.lat, r.lng, Number(r.timezone)])
writeFileSync('src/data/cities.kz.json', `[\n${list.map(r => JSON.stringify(r)).join(',\n')}\n]\n`)
console.log(`Населённых пунктов: ${list.length}`)
