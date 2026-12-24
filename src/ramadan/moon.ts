/** От новолуния до новолуния, дней. */
const MONTH = 29.530588
/** Сколько дней прошло с новолуния. Среднее движение луны: ошибка до полусуток, на рисунке её не видно. */
export const moonAge = (at: Date) => { const days = (at.getTime() - Date.parse('2000-01-06T18:14:00Z')) / 864e5 % MONTH; return days < 0 ? days + MONTH : days }
/** Освещённая часть луны в круге радиусом 10, как её видно в северном полушарии. */
export function moonPath(age: number) {
  const cos = Math.cos(2 * Math.PI * age / MONTH), grows = age <= MONTH / 2, thin = cos > 0
  return `M0-10A10 10 0 0 ${grows ? 1 : 0} 0 10A${+(Math.abs(cos) * 10).toFixed(2)} 10 0 0 ${grows !== thin ? 1 : 0} 0-10z`
}
/** Откуда на луну светит солнце, если смотреть с земли в северном полушарии: [вправо, к нам]. Для объёмной луны. */
export const sunSide = (age: number): [number, number] => { const a = 2 * Math.PI * age / MONTH; return [Math.sin(a), -Math.cos(a)] }
