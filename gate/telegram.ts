import {access, type Telegram} from './access'
import {blobShelf} from './blob'

/** Настоящий Telegram. Токен бота стоит в адресе, поэтому ни адрес, ни ошибку с ним в журнал не пишем. */
const telegram: Telegram = async (method, body) => {
  let r: Response
  try { r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(8_000)}) } catch { throw new Error('telegram') }
  const a = await r.json().catch(() => null) as {ok?: boolean; result?: {username?: string}} | null
  if (!a?.ok) throw new Error('telegram')
  return a.result ?? {}
}
/** Без токена бота или с коротким ключом доступа через Telegram нет ни у кого. */
export const real = (() => {
  const key = process.env.ACCESS_KEY ?? '', ready = !!process.env.TELEGRAM_BOT_TOKEN && key.length >= 32
  return {key, ready, ...access(blobShelf('access'), telegram, key)}
})()
export const off = async () => new Response('{"error":"later"}', {status: 503, headers: {'content-type': 'application/json'}})
