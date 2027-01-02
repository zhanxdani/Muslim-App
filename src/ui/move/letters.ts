/**
 * Арабские и кыргызские буквы (они же в знаках сома и рубля) есть не на каждой странице, и браузер берёт их, только когда встретит.
 * Тогда на новой странице строки перестраиваются на глазах, поэтому берём заранее, когда открытая страница уже готова.
 */
export function letters() {
  const load = () => {
    const look = getComputedStyle(document.documentElement)
    for (const [font, sample] of [['500 1rem "Scheherazade New"', 'ا'], [`1rem ${look.getPropertyValue('--font')}`, 'ө'], [`1rem ${look.getPropertyValue('--display')}`, 'ө']] as const) document.fonts?.load(font, sample).catch(() => {})
  }
  if (document.readyState === 'complete') load()
  else addEventListener('load', load, {once: true})
  return () => removeEventListener('load', load)
}
