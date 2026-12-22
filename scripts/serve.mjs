// Отдаёт собранный сайт для проверок: node scripts/serve.mjs <папка> <порт>
import {createServer} from 'node:http'
import handler from 'serve-handler'
const [dir = 'out', port = '4173'] = process.argv.slice(2)
createServer((req, res) => handler(req, res, {public: dir, trailingSlash: true, cleanUrls: true, headers: [{source: '**', headers: [{key: 'Cache-Control', value: 'no-cache'}]}]})).listen(+port, () => console.log(`http://localhost:${port}`))
