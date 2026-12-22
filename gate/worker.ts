/** Вход на закрытый показ: без кода не отдаётся ни одна страница. Стоит перед собранным сайтом на Cloudflare Workers. */
type Env = {ASSETS: {fetch(r: Request): Promise<Response>}; CODE?: string}

/** Религиозных текстов здесь нет, а браузер просит эти файлы без отметки о входе. */
const OPEN = /^\/(manifest\.webmanifest|robots\.txt|(apple-)?icon(-\w+)?\.(png|svg))$/
const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '')
const hash = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`put:${s}`)))].map(b => b.toString(16).padStart(2, '0')).join('')

const door = (status: number, note: string) => new Response(`<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Закрытый показ</title><link rel="icon" href="/icon.svg">
<style>:root{color-scheme:light dark}body{margin:0;min-height:100svh;display:grid;place-items:center;background:light-dark(#eaf8fb,#0d2a33);color:light-dark(#0d2a33,#e4f1f1);font:18px/1.5 system-ui,sans-serif}main{width:min(100% - 32px,360px)}img{width:72px;height:72px;border-radius:16px}h1{font-size:28px;line-height:1.2;margin:16px 0 8px}p{margin:0 0 16px}label{display:block;font-weight:700;margin-bottom:6px}input,button{box-sizing:border-box;width:100%;min-height:52px;border-radius:12px;font:inherit;font-size:20px}input{border:2px solid light-dark(#0b7a84,#7fe0dc);background:light-dark(#fff,#143a45);color:inherit;padding:0 14px;letter-spacing:.06em}button{margin-top:12px;border:0;background:light-dark(#0b7a84,#7fe0dc);color:light-dark(#fff,#0d2a33);font-weight:700}:focus-visible{outline:3px solid #ff7a45;outline-offset:2px}</style></head>
<body><main><img src="/icon.svg" alt=""><h1>Закрытый показ</h1><p role="status">${note}</p>${status === 401 ? '<form><label for="kod">Код из приглашения</label><input id="kod" name="kod" inputmode="numeric" autocomplete="off" required><button>Войти</button></form>' : ''}</main></body></html>`,
{status, headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer'}})

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url), code = digits(env.CODE)
    // без настоящего кода закрыто для всех
    if (code.length < 10) return door(503, 'Вход пока не настроен.')
    const key = await hash(code), typed = url.searchParams.get('kod')
    if (typed !== null) {
      if ((await hash(digits(typed))) !== key) return door(401, 'Код не подошёл. Проверьте цифры и попробуйте ещё раз.')
      url.searchParams.delete('kod')
      return new Response(null, {status: 303, headers: {location: url.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': `vhod=${key}; Path=/; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`}})
    }
    const inside = (request.headers.get('cookie') ?? '').split(/;\s*/).includes(`vhod=${key}`)
    if (!inside && !OPEN.test(url.pathname)) return door(401, 'Сайт пока открыт только для приглашённых.')
    const file = await env.ASSETS.fetch(request), headers = new Headers(file.headers)
    headers.set('x-robots-tag', 'noindex, nofollow')
    return new Response(file.body, {status: file.status, statusText: file.statusText, headers})
  },
}
