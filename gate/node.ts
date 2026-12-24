import type {IncomingMessage, ServerResponse} from 'node:http'

/** Даёт обработчику обычный Request и возвращает его ответ. Тело длиннее предела дальше не читается. */
export const node = (handle: (r: Request) => Promise<Response>, limit = 300_000) => async (req: IncomingMessage, res: ServerResponse) => {
  const parts: Buffer[] = []
  let size = 0
  for await (const part of req) { size += (part as Buffer).length; if (size <= limit) parts.push(part as Buffer) }
  const headers = new Headers(Object.entries(req.headers).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)] as [string, string]])))
  const body = req.method === 'GET' || req.method === 'HEAD' ? null : Buffer.concat(parts)
  const r = size > limit ? new Response('{"error":"big"}', {status: 413, headers: {'content-type': 'application/json'}}) : await handle(new Request(`http://localhost${req.url}`, {method: req.method!, headers, body}))
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text())
}
