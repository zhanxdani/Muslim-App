export type City = {id: number; title: string; region: string; lat: string; lng: string; tz: number}
type Row = [number, string, string, string, string, number]

/** Русские названия городов. Первое показываем, по остальным тоже находим. */
const RU: Record<number, string[]> = {
  2: ['Конаев', 'Капчагай', 'Капшагай'], 3: ['Астана', 'Нур-Султан', 'Целиноград', 'Акмола'], 7: ['Уральск'], 17: ['Кокшетау'], 18: ['Атырау', 'Гурьев'], 20: ['Актобе', 'Актюбинск'],
  22: ['Ушарал'], 24: ['Кандыагаш'], 27: ['Кульсары'], 29: ['Аягоз', 'Аягуз'], 30: ['Усть-Каменогорск'], 32: ['Семей', 'Семипалатинск'], 33: ['Жанатас'], 34: ['Каратау'], 35: ['Тараз', 'Джамбул'],
  36: ['Балхаш'], 38: ['Жезказган', 'Джезказган'], 39: ['Караганда'], 40: ['Сатпаев'], 41: ['Аркалык'], 42: ['Костанай', 'Кустанай'], 44: ['Байконур', 'Ленинск'], 46: ['Кызылорда', 'Кзыл-Орда'], 47: ['Актау', 'Шевченко'],
  50: ['Жанаозен'], 51: ['Петропавловск'], 52: ['Экибастуз'], 54: ['Жетысай'], 55: ['Сарыагаш'], 57: ['Шымкент', 'Чимкент'], 58: ['Туркестан'], 59: ['Аксай'], 69: ['Лисаковск'], 71: ['Аральск'], 72: ['Алматы', 'Алма-Ата'],
  73: ['Талгар'], 75: ['Каскелен'], 79: ['Каражал'], 93: ['Эмба'], 109: ['Темиртау'], 112: ['Алга'], 113: ['Аксу'], 137: ['Косшы'], 143: ['Текели'], 146: ['Каркаралинск'], 150: ['Акколь'], 153: ['Есиль'], 160: ['Есик', 'Иссык'],
  161: ['Сарканд'], 162: ['Талдыкорган'], 163: ['Уштобе'], 165: ['Приозёрск'], 166: ['Сарань'], 168: ['Житикара'], 169: ['Тобыл', 'Затобольск'], 170: ['Казалинск'], 171: ['Булаево'], 172: ['Мамлютка'], 173: ['Сергеевка'], 174: ['Алтай', 'Зыряновск'],
}
const TOWN = / қаласы$/
export const cityName = (c: City) => RU[c.id]?.[0] ?? c.title.replace(TOWN, '')

/** Кого показать сразу, чтобы не печатать: Алматы, Астана, Шымкент, Актобе, Караганда, Тараз, Усть-Каменогорск, Атырау. */
const BIG = [72, 3, 57, 20, 39, 35, 30, 18]
export const bigCities = (cities: City[]) => BIG.flatMap(id => cities.find(c => c.id === id) ?? [])

const SAME: Record<string, string> = {қ: 'к', ғ: 'г', ә: 'а', ө: 'о', ұ: 'у', ү: 'у', і: 'и', ң: 'н', һ: 'х', ё: 'е', э: 'е', ы: 'и', й: 'и'}
const plain = (s: string) => s.toLowerCase().replace(/[қғәөұүіңһёэый]/g, c => SAME[c]!).replace(/[^a-zа-я0-9]|[ъь]/g, '')

let all: Promise<City[]> | null = null
/** Список большой, поэтому загружается только при выборе города. */
export const loadCities = () => (all ??= import('@/data/cities.kz.json').then(m => (m.default as Row[]).map(([id, title, region, lat, lng, tz]) => ({id, title, region, lat, lng, tz})), e => { all = null; throw e })) // не вышло без сети: в следующий раз пробуем заново

export function searchCity(q: string, cities: City[]): City[] {
  const want = plain(q)
  if (!want) return []
  const found: {c: City; rank: number}[] = []
  for (const c of cities) {
    const town = TOWN.test(c.title), names = [c.title.replace(TOWN, ''), ...(RU[c.id] ?? [])].map(plain)
    const how = names.includes(want) ? 0 : names.some(n => n.startsWith(want)) ? 2 : names.some(n => n.includes(want)) ? 4 : -1
    if (how >= 0) found.push({c, rank: how + (town ? 0 : 1)})
  }
  return found.sort((a, b) => a.rank - b.rank || a.c.title.length - b.c.title.length || a.c.id - b.c.id).slice(0, 20).map(f => f.c)
}
