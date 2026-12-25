// Отдаёт собранный сайт для проверок: tsx scripts/serve.ts <папка> <порт>. Аккаунты лежат в памяти и пропадают вместе с сервером.
import {createServer} from 'node:http'
import {underKy} from './under-ky'
import handler from 'serve-handler'
import {accounts} from '../gate/account'
import {node} from '../gate/node'
import {known} from './known-price'
import {memoryShelf} from '../gate/shelf'

const [dir = 'out', port = '4173'] = process.argv.slice(2), api = node(accounts(memoryShelf())), price = node(known)
const files = {trailingSlash: true, cleanUrls: true, headers: [{source: '**', headers: [{key: 'Cache-Control', value: 'no-cache'}]}, {source: '_next/static/**', headers: [{key: 'Cache-Control', value: 'private, max-age=31536000, immutable'}]}]}
createServer((req, res) => (req.url === '/api/account'
  ? api(req, res) : req.url === '/api/price' ? price(req, res)
  : handler(req, res, {public: underKy(req, res) ? `${dir}/ky` : dir, ...files})
)).listen(+port, () => console.log(`http://localhost:${port}`))
