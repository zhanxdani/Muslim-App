/** Новая карточка въезжает с той стороны, куда листают. Кто просил без движения, видит её сразу. */
export function slide(el: Element | null, way: number) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.animate?.([{opacity: 0, translate: `${way < 0 ? -44 : 44}px 0`}, {opacity: 1, translate: '0 0'}], {duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)'})
}
