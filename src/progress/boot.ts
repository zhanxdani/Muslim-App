import {LANG, type Lang} from '@/i18n/lang'

export const KEY = 'put.v1'
/** Ставит вид и размер текста до первой отрисовки, чтобы экран не мигал. data-new прячет главную, пока идёт переход к первому запуску, data-mid первую карточку урока, начатого раньше, data-acc держит место под карточку аккаунта. */
/** Выбранный язык помнится: чужая сборка сразу уводит на свою, на ту же страницу. Кто язык не выбирал, остаётся там, куда пришёл. */
const toOwn = (lang: Lang) => (lang === 'ky' ? `if(p.lang==='ru')location.replace((location.pathname.slice(3)||'/')+location.search+location.hash);` : `if(p.lang==='ky'&&!/^\\/ky(\\/|$)/.test(location.pathname))location.replace('/ky'+location.pathname+location.search+location.hash);`)
export const bootFor = (lang: Lang) => `try{var h=document.documentElement,p={};try{p=JSON.parse(localStorage.getItem('${KEY}'))||{}}catch(e){}${toOwn(lang)}if(!p.met)h.dataset.new='';if(p.look==='calm')h.dataset.look='calm';if(p.scale)h.style.setProperty('--scale',+p.scale||1);var l=location.pathname.split('/')${lang === 'ky' ? '.slice(1)' : ''};if(l[1]==='urok'&&p.at&&p.at[l[2]])h.dataset.mid='';if(JSON.parse(localStorage.getItem('put.account')))h.dataset.acc=''}catch(e){}`
  // то же, что skyNow в ui/scene/sky.ts, но до загрузки программы
  + `try{var d=new Date,m=[300,420,930,1110,1200],n=d.getHours()*60+d.getMinutes(),s=null;try{s=JSON.parse(localStorage.getItem('put.sky'))}catch(e){}if(s&&s.marks&&s.marks.length===5&&s.marks.every(Number.isFinite)&&Number.isFinite(s.tz)){m=s.marks;n=((d.getUTCHours()*60+d.getUTCMinutes()+s.tz*60)%1440+1440)%1440}document.documentElement.dataset.sky=(m[4]>m[3]?n>=m[4]||n<m[0]:n>=m[4]&&n<m[0])?'isha':n<m[1]&&n>=m[0]?'fajr':n<m[2]&&n>=m[1]?'day':n<m[3]&&n>=m[2]?'asr':'maghrib'}catch(e){}`
export const bootScript = bootFor(LANG)
