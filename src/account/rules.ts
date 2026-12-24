/** Одно и то же имя, как бы его ни набрали: регистр и лишние пробелы не важны. */
export const plainName = (name: string) => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
/** Имя: буквы, цифры, пробел, точка, дефис и подчёркивание. Почта и телефон сюда не подходят нарочно: лишних сведений о человеке мы не просим. */
export function nameError(name: string): 'short' | 'long' | 'signs' | null {
  const n = plainName(name)
  if ([...n].length < 2) return 'short'
  if ([...n].length > 30) return 'long'
  return /^[\p{L}\p{M}\p{N} ._-]+$/u.test(n) && !/^[\d ._-]{7,}$/.test(n) ? null : 'signs'
}
const EASY = /^(.{1,3})\1+.{0,2}$|^(0?1234567890?|87654321|qwerty\w*|йцукен.*|password\w*|parol\w*|пароль\d*|bismillah\d*|бисмиллях?\d*|allah\w*|muhammad\d*)$/
export function passwordError(password: string, name: string): 'short' | 'easy' | null {
  const p = password.normalize('NFKC')
  if ([...p].length < 8) return 'short'
  const low = p.toLowerCase()
  return EASY.test(low) || /^\d{8,9}$/.test(low) || low === plainName(name) ? 'easy' : null
}
