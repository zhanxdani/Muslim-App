// Закрытый показ на своей машине: тот же вход и те же файлы, что уходят на Vercel. tsx scripts/gate-server.ts <порт>
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import handler from 'serve-handler'
import {accounts} from '../gate/account'
import {node} from '../gate/node'
import {RANGES, kgTimes} from '../gate/times-kg'
import {known} from './known-price'
import {underKy} from './under-ky'
import {memoryShelf} from '../gate/shelf'

const port = process.argv[2] ?? '4175', api = node(accounts(memoryShelf(), {limited: true})), price = node(known)
// муфтият в проверках не трогаем: отвечаем его же настоящими ответами для Бишкека из tests/fixtures
const times = node(kgTimes(async (id, from) => { const year = Number(from.slice(6)); return id === 1 ? Response.json((JSON.parse(readFileSync(`tests/fixtures/kg-bishkek-${year}-parts.json`, 'utf8')) as unknown[])[RANGES(year).findIndex(r => r[0] === from)]) : new Response('', {status: 404}) }))
process.env.CODE ??= readFileSync('.dev.vars', 'utf8').match(/CODE="?(\d+)/)![1]
const {default: gate} = (await import(pathToFileURL('.vercel/output/functions/_middleware.func/index.js').href)) as typeof import('../gate/middleware')
createServer(async (req, res) => {
  const r = await gate(new Request(`http://localhost:${port}${req.url}`, {headers: {cookie: req.headers.cookie ?? ''}}))
  r.headers.forEach((v, k) => { if (k !== 'x-middleware-next') res.setHeader(k, v) })
  if (r.headers.has('x-middleware-next')) return req.url === '/api/account' ? api(req, res) : req.url === '/api/price' ? price(req, res) : req.url?.startsWith('/api/times-kg?') ? times(req, res) : handler(req, res, {public: underKy(req, res) ? '.vercel/output/static/ky' : '.vercel/output/static', trailingSlash: true, cleanUrls: true})
  res.writeHead(r.status).end(await r.text())
}).listen(+port)
