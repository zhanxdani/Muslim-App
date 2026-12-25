/** Какое число показать через elapsed мс, если считаем до total за lasts мс. Быстро в начале, мягко в конце. */
export const countAt = (total: number, elapsed: number, lasts: number): number => {
  if (lasts <= 0 || elapsed >= lasts) return total
  const k = Math.max(0, elapsed / lasts)
  return Math.round(total * (1 - (1 - k) ** 3))
}
