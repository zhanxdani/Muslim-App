export const KEY = 'put.v1'
/** Ставит вид и размер текста до первой отрисовки, чтобы экран не мигал. data-new прячет главную, пока идёт переход к первому запуску. */
export const bootScript = `try{var h=document.documentElement,p={};try{p=JSON.parse(localStorage.getItem('${KEY}'))||{}}catch(e){}if(!p.met)h.dataset.new='';if(p.look==='calm')h.dataset.look='calm';if(p.scale)h.style.setProperty('--scale',+p.scale||1)}catch(e){}`
