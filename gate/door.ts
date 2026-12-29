import {arch, forest, land, onion, peak} from '../src/ui/scene/shape'

/** Страница входа. Своих файлов сайта ей брать нельзя: они закрыты, поэтому пейзаж нарисован прямо здесь. */
const CSS = `:root{color-scheme:light dark;--ink:light-dark(#0c3140,#eef6f8);--card:light-dark(#fff,#143843);--key:light-dark(#0b7a84,#7fe0dc)}
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;overflow-x:hidden;padding:24px 16px 34svh;background:linear-gradient(light-dark(#4cb4db,#07182f),light-dark(#96d8ea,#0f3353) 46%,light-dark(#e9f8ee,#2b6380) 82%) fixed;color:var(--ink);font:18px/1.5 system-ui,sans-serif}
.land{position:fixed;inset:auto 0 0;width:100%;height:46svh;z-index:-1}.a{fill:light-dark(#a5d3de,#285070)}.b{fill:light-dark(#76b3c6,#1a3d5c)}.h{fill:light-dark(#5fa0b6,#15334e);opacity:.34}.e{fill:light-dark(#5fae90,#12384a)}.f{stop-color:light-dark(#e9f8ee,#2b6380)}.s{fill:light-dark(#fff,#b7d5e4)}.c{fill:light-dark(#9ad7a6,#1b4c5f)}.d{fill:light-dark(#3fa57f,#0f3343)}.w{fill:light-dark(#fbfdfc,#c9dee8)}.t{fill:light-dark(#0c8b95,#1f7389)}.g{fill:light-dark(#1c4b57,#ffd673)}
main{width:min(100%,400px);padding:28px;border-radius:28px;background:var(--card);box-shadow:0 24px 60px -30px #04202b}img{display:block;width:60px;height:60px;border-radius:16px}h1{font-size:30px;line-height:1.15;margin:16px 0 8px}p{margin:0}label{display:block;font-weight:700;margin:18px 0 6px}
input,button{width:100%;min-height:54px;border-radius:16px;font:inherit;font-size:20px}input{border:2px solid var(--key);background:transparent;color:inherit;padding:0 14px;letter-spacing:.06em}button{margin-top:14px;border:0;background:#ff7a45;color:#3a1000;font-weight:800;box-shadow:0 5px 0 #cf5320;cursor:pointer}details{margin-top:20px}summary{cursor:pointer;min-height:44px;padding:8px 0;font-weight:700;color:var(--key)}[hidden]{display:none}#ask{margin-top:24px;padding-top:4px;border-top:1px solid light-dark(#cfe0e4,#2c5561)}#ask input{letter-spacing:0}#ask .s1{margin-top:14px;font-size:16px}#wt{padding-top:16px}#ask button{background:var(--key);color:light-dark(#fff,#06262a);box-shadow:none}:focus-visible{outline:3px solid light-dark(#d1401f,#ff8461);outline-offset:3px}`
const FAR = [[90, 120, 260, 240], [420, 90, 270, 260], [760, 130, 240, 240], [1060, 86, 270, 270], [1360, 120, 260, 220]], NEAR = [[240, 190, 260, 250], [560, 150, 260, 270], [900, 120, 290, 300], [1230, 170, 260, 260]]
const range = (list: number[][], base: number, tone: string, id: string) => list.map(([x, top, left, right], i) => {
  const p = peak({x: x!, top: top!, left: left!, right: right!, base, snow: 0.7, seed: i + 3})
  return `<clipPath id="${id}${i}"><path d="${p.body}"/></clipPath><path class="${tone}" d="${p.body}"/><g clip-path="url(#${id}${i})"><path class="s" d="${p.snow}"/><path class="h" d="${p.shade}"/></g>`
}).join('')
const domed = (x: number, y: number, w: number, h: number) => `<path class="t" d="${onion(x, y, w, h)}"/>`
const LAND = `<svg class="land" viewBox="0 0 1440 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="m" x2="0" y2="1"><stop class="f" stop-opacity="0"/><stop offset=".7" class="f" stop-opacity=".75"/><stop offset="1" class="f" stop-opacity=".1"/></linearGradient></defs>${range(FAR, 380, 'a', 'x')}<path fill="url(#m)" d="M0 200h1440v170H0z"/>${range(NEAR, 390, 'b', 'y')}<path fill="url(#m)" d="M0 260h1440v130H0z"/><path class="e" d="${forest({from: -20, to: 1460, y: 356, tall: 44, seed: 11, bend: 6})}"/><path class="c" d="${land([[-20, 362], [240, 344], [560, 352], [900, 358], [1200, 342], [1460, 350]], 470)}"/><g transform="translate(720 366)"><path class="w" d="M-88 0v-54h176V0zM-112 0v-112h15V0zM97 0v-112h15V0zM-40-54v-18h80v18z"/>${domed(0, -70, 42, 74)}${domed(-60, -54, 20, 34)}${domed(60, -54, 20, 34)}${domed(-104.5, -112, 9, 30)}${domed(104.5, -112, 9, 30)}<path class="g" d="${arch(0, 0, 15, 26)}${[-70, -46, 46, 70].map(x => arch(x, -12, 6, 17)).join('')}"/></g><path class="d" d="${land([[-20, 412], [260, 388], [600, 398], [980, 414], [1240, 404], [1460, 384]], 470)}"/></svg>`

/** Нельзя встроить сайт в чужую страницу и выдать один вид файла за другой. */
export const SAFE = {'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff'}

const LOGIN = `<details><summary>Войти по имени и паролю</summary><form method="post"><label for="login">Имя</label><input id="login" name="imya" autocomplete="username" autocapitalize="none" spellcheck="false" required><label for="parol">Пароль</label><input id="parol" name="parol" type="password" autocomplete="current-password" required><button>Войти с паролем</button></form></details>`
/** Просьба о доступе. Ответ владельца страница узнаёт сама: сначала часто, потом реже, а через четверть часа ждёт нажатия. */
const ASK = `<section id="ask"><form id="pr"><label for="imya">Нет кода? Как вас зовут?</label><input id="imya" maxlength="60" autocomplete="name" required><button>Попросить доступ</button><p class="s1">Имя увидит владелец сайта, он ответит в Telegram.</p></form><div id="wt" hidden><p id="st" role="status"></p><button type="button" id="ck">Проверить ответ</button></div></section>
<script>(()=>{const $=i=>document.getElementById(i),f=$('pr'),w=$('wt'),s=$('st'),c=$('ck');let n=0,t
const go=b=>fetch('/api/access',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(async r=>({code:r.status,...await r.json()})).catch(()=>({code:0}))
const show=x=>{f.hidden=true;w.hidden=false;s.textContent=x}
const look=async()=>{clearTimeout(t);const a=await go({op:'state'});if(a.state==='yes'){show('Доступ открыт. Открываю сайт…');location.reload();return}
if(a.state==='no'){show('Владелец сайта не открыл доступ.');c.hidden=true;return}
if(a.state==='wait'){show('Запрос № '+a.number+' отправлен. Ждём ответа владельца, эту страницу можно не закрывать.');n++;if(n<60)t=setTimeout(look,n<24?5000:20000)}
else if(a.state!=='none'&&!w.hidden)show('Нет связи. Нажмите «Проверить ответ».')}
c.onclick=()=>{n=0;look()}
f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;const a=await go({op:'ask',name:$('imya').value});b.disabled=false
if(a.code===201){n=0;look()}else f.querySelector('.s1').textContent=a.code===429?'Запросов слишком много. Попробуйте через час.':a.code===400?'Напишите имя, не длиннее 60 букв.':'Запрос не отправился. Попробуйте ещё раз чуть позже.'}
look()})()</script>`

export const door = (status: number, note: string, {ask = false, login = false} = {}) => new Response(`<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Закрытый показ</title><link rel="icon" href="/icon.svg"><style>${CSS}</style></head>
<body>${LAND}<main><img src="/icon.svg" alt=""><h1>Закрытый показ</h1><p role="status">${note}</p>${status === 401 ? '<form><label for="kod">Код из приглашения</label><input id="kod" name="kod" inputmode="numeric" autocomplete="off" required><button>Войти</button></form>' : ''}${status === 401 && login ? LOGIN : ''}${status === 401 && ask ? ASK : ''}</main></body></html>`,
{status, headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', ...SAFE}})
