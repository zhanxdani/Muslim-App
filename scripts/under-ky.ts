import type {IncomingMessage, ServerResponse} from 'node:http'

/** Кыргызская сборка лежит в папке ky со своей страницей «не найдено». Отдаём её как отдельный сайт: срезаем /ky у адреса и возвращаем его в переадресациях. true: запрос к ней. */
export function underKy(req: IncomingMessage, res: ServerResponse) {
  if (!/^\/ky(\/|$)/.test(req.url ?? '')) return false
  req.url = req.url!.slice(3) || '/'
  const head = res.writeHead.bind(res) as (...a: unknown[]) => ServerResponse
  res.writeHead = ((code: number, ...rest: unknown[]) => {
    const h = rest.at(-1)
    if (h && typeof h === 'object' && 'Location' in h && typeof h.Location === 'string' && h.Location.startsWith('/')) (h as {Location: string}).Location = `/ky${h.Location}`
    return head(code, ...rest)
  }) as typeof res.writeHead
  return true
}
