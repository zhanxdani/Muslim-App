export const KEY = 'put.v1'
/** Ставит вид и размер текста до первой отрисовки, чтобы экран не мигал. */
export const bootScript = `try{var p=JSON.parse(localStorage.getItem('${KEY}'))||{},h=document.documentElement;if(p.look==='calm')h.dataset.look='calm';if(p.scale)h.style.setProperty('--scale',+p.scale||1)}catch(e){}`
