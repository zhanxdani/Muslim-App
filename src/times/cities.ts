import {t} from '@/i18n/ru'
import {kmBetween} from '@/qibla/where'

/**
 * tz: часы от Гринвича, для городов Кыргызстана и Казахстана. zone: имя пояса, у остальных городов. land: страна, код из двух букв.
 * near: город из списка муфтията, чьё готовое расписание подходит этому месту. names: другие имена, нужны только для поиска.
 */
export type City = {id: number; title: string; region: string; lat: string; lng: string; tz: number; zone?: string; land?: string; near?: City; names?: string[]}
type Row = [number, string, string, string, string, number]
/** Номер GeoNames, имя по-русски, имя латиницей (пусто, если то же), страна, координаты, номер пояса, другие имена. */
type WorldRow = [number, string, string, string, number, number, number, ...string[]]
type World = {zones: string[]; capitals: number[]; countries: Record<string, string[]>; cities: WorldRow[]}

/** Места Кыргызстана идут с номерами от 20001: это номер места в расписании муфтията плюс 20000. С номерами Казахстана они не пересекаются. */
const KG = 20000
/** Города остального мира: номер GeoNames плюс сто миллионов. */
export const WORLD = 1e8
/** Место, где человек сейчас. Свои места человека идут дальше: −2, −3 и так далее. */
export const HERE = -1
/** Страна: kg, kz или код из двух букв. */
export const countryOf = (c: {id: number; land?: string}): string => c.land ?? (c.id > KG ? 'kg' : 'kz')
/** Город из списка муфтията Кыргызстана или Казахстана: для него есть готовое расписание. */
export const listed = (c: {id: number}) => c.id > 0 && c.id < WORLD
export const tableOf = (c: City): City | null => (listed(c) ? c : c.near ?? null)

/** Русские названия городов. Первое показываем, по остальным тоже находим. */
const RU: Record<number, string[]> = {
  20001: ['Бишкек', 'Фрунзе'], 20006: ['Балыкчы', 'Балыкчи', 'Рыбачье'], 20007: ['Каракол', 'Пржевальск'], 20009: ['Боконбаево', 'Бокомбаево'], 20022: ['Токмок', 'Токмак'], 20042: ['Манас', 'Джалал-Абад', 'Жалал-Абад'],
  20045: ['Узген', 'Озгон'], 20059: ['Раззаков', 'Исфана'], 20060: ['Сулюкта', 'Сулукту'], 20061: ['Кызыл-Кия', 'Кызыл-Кыя'], 20087: ['Массы', 'Маасы', 'Ноокен'], 20129: ['Тюп', 'Туп'],
  2: ['Конаев', 'Капчагай', 'Капшагай'], 3: ['Астана', 'Нур-Султан', 'Целиноград', 'Акмола'], 7: ['Уральск'], 17: ['Кокшетау'], 18: ['Атырау', 'Гурьев'], 20: ['Актобе', 'Актюбинск'],
  22: ['Ушарал'], 24: ['Кандыагаш'], 27: ['Кульсары'], 29: ['Аягоз', 'Аягуз'], 30: ['Усть-Каменогорск'], 32: ['Семей', 'Семипалатинск'], 33: ['Жанатас'], 34: ['Каратау'], 35: ['Тараз', 'Джамбул'],
  36: ['Балхаш'], 38: ['Жезказган', 'Джезказган'], 39: ['Караганда'], 40: ['Сатпаев'], 41: ['Аркалык'], 42: ['Костанай', 'Кустанай'], 44: ['Байконур', 'Ленинск'], 46: ['Кызылорда', 'Кзыл-Орда'], 47: ['Актау', 'Шевченко'],
  50: ['Жанаозен'], 51: ['Петропавловск'], 52: ['Экибастуз'], 54: ['Жетысай'], 55: ['Сарыагаш'], 57: ['Шымкент', 'Чимкент'], 58: ['Туркестан'], 59: ['Аксай'], 69: ['Лисаковск'], 71: ['Аральск'], 72: ['Алматы', 'Алма-Ата'],
  73: ['Талгар'], 75: ['Каскелен'], 79: ['Каражал'], 93: ['Эмба'], 109: ['Темиртау'], 112: ['Алга'], 113: ['Аксу'], 137: ['Косшы'], 143: ['Текели'], 146: ['Каркаралинск'], 150: ['Акколь'], 153: ['Есиль'], 160: ['Есик', 'Иссык'],
  161: ['Сарканд'], 162: ['Талдыкорган'], 163: ['Уштобе'], 165: ['Приозёрск'], 166: ['Сарань'], 168: ['Житикара'], 169: ['Тобыл', 'Затобольск'], 170: ['Казалинск'], 171: ['Булаево'], 172: ['Мамлютка'], 173: ['Сергеевка'], 174: ['Алтай', 'Зыряновск'],
}
const TOWN = / қаласы$/
export const cityName = (c: City): string => (c.id === HERE ? t.city.mine(c.region) : RU[c.id]?.[0] ?? c.title.replace(TOWN, ''))

const own = ([id, title, region, lat, lng, tz]: Row): City => ({id, title, region, lat, lng, tz})
/** Города под рукой: те же строки, что в большом списке, но выбрать их можно сразу, даже пока список не загрузился или нет сети. */
const HAND = ([
  [20001, 'Бишкек', 'Бишкек', '42.87', '74.59', 6], [20002, 'Ош', 'Ош', '40.53', '72.80', 6], [20042, 'Манас', 'Джалал-Абадская область', '40.93', '73.00', 6], [20007, 'Каракол', 'Иссык-Кульская область', '42.49', '78.39', 6],
  [72, 'Алматы қаласы', 'Республикалық маңызы бар қалалар', '43.238293', '76.945465', 5], [3, 'Астана қаласы', 'Республикалық маңызы бар қалалар', '51.133333', '71.433333', 5], [57, 'Шымкент қаласы', 'Республикалық маңызы бар қалалар', '42.368009', '69.612769', 5], [39, 'Қарағанды қаласы', 'Қарағанды облысы', '49.806406', '73.085485', 5],
  [42, 'Қостанай қаласы', 'Қостанай облысы', '53.219333', '63.634194', 5], [46, 'Қызылорда қаласы', 'Қызылорда облысы', '44.842544', '65.502563', 5], [20, 'Ақтөбе қаласы', 'Ақтөбе облысы', '50.300377', '57.154555', 5], [47, 'Ақтау қаласы', 'Маңғыстау облысы', '43.635379', '51.169135', 5], [18, 'Атырау қаласы', 'Атырау облысы', '47.116667', '51.883333', 5], [7, 'Орал қаласы', 'Батыс Қазақстан облысы', '51.204019', '51.370537', 5],
] as Row[]).map(own)
/** Кого показать сразу, чтобы не печатать. Первым Бишкек: сайт делается прежде всего для него. Дальше Ош, Манас (Джалал-Абад), Каракол, Алматы, Астана, Шымкент, Караганда. */
export const bigCities = HAND.slice(0, 8)
/** Главные города Европы: Москва, Стамбул, Лондон, Париж, Берлин, Рим, Мадрид, Варшава, Вена, Амстердам, Брюссель, Стокгольм. */
const EUROPE = [524901, 745044, 2643743, 2988507, 2950159, 3169070, 3117735, 756135, 2761369, 2759794, 2800866, 2673730]
export const europe = (cities: City[]) => EUROPE.flatMap(id => cities.find(c => c.id === WORLD + id) ?? [])
/** Города, где много наших земляков, и две святыни: Мекка, Медина, Ташкент, Санкт-Петербург, Екатеринбург, Новосибирск, Дубай, Сеул, Нью-Йорк. */
const ABROAD = [104515, 109223, 1512569, 498817, 1486209, 1496747, 292223, 1835848, 5128581]
export const abroad = (cities: City[]) => ABROAD.flatMap(id => cities.find(c => c.id === WORLD + id) ?? [])
let capitalIds = new Set<number>()
export const capitals = (cities: City[]) => cities.filter(c => capitalIds.has(c.id)).sort((a, b) => a.title.localeCompare(b.title, 'ru'))

const SAME: Record<string, string> = {ß: 'ss', ø: 'o', ł: 'l', ı: 'i', đ: 'd', æ: 'ae', қ: 'к', ғ: 'г', ә: 'а', ө: 'о', ұ: 'у', ү: 'у', і: 'и', ң: 'н', һ: 'х', ё: 'е', э: 'е', ы: 'и', й: 'и'}
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ßøłıđæқғәөұүіңһёэый]/g, c => SAME[c]!).replace(/[^a-zа-я0-9]|[ъь]/g, '')

let all: Promise<City[]> | null = null
/** Список большой, поэтому загружается только при выборе города. */
export const loadCities = () => (all ??= Promise.all([import('@/data/cities.kg.json'), import('@/data/cities.kz.json'), import('@/data/cities.world.json')]).then(([kg, kz, rest]) => {
  const near = [kg, kz].flatMap(m => (m.default as Row[]).map(own)), world = rest.default as unknown as World
  capitalIds = new Set(world.capitals.map(id => WORLD + id))
  return [...near, ...world.cities.map(([id, title, latin, land, lat, lng, zone, ...more]): City => ({id: WORLD + id, title, region: world.countries[land]![t.city.land]!, lat: String(lat), lng: String(lng), tz: 0, zone: world.zones[zone]!, land: land!.toLowerCase(), names: [latin || title, ...more]}))]
}, e => { all = null; throw e })) // не вышло без сети: в следующий раз пробуем заново

/** Имена для поиска считаются один раз на весь список. */
const indexes = new WeakMap<City[], string[][]>()
function namesOf(cities: City[]) {
  let index = indexes.get(cities)
  if (!index) indexes.set(cities, index = cities.map(c => [...new Set([c.title.replace(TOWN, ''), ...(RU[c.id] ?? []), ...(c.names ?? [])].map(plain))]))
  return index
}
/** Сколько букв надо исправить, чтобы из a вышло b. Больше max уже не важно. */
function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let row = Array.from({length: b.length + 1}, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)))
    if (Math.min(...next) > max) return max + 1
    row = next
  }
  return row[b.length]!
}
/** Сначала точное имя, потом начало, потом середина. При равном сначала города своих муфтиятов, потом мира, самые большие впереди, потом сёла. Если не нашлось ничего, прощаем опечатку. */
export function searchCity(q: string, cities: City[]): City[] {
  const want = plain(q)
  if (!want) return []
  const index = namesOf(cities), found: {c: City; rank: number; order: number}[] = []
  const look = (how: (names: string[]) => number) => cities.forEach((c, order) => {
    const at = how(index[order]!)
    if (at >= 0) found.push({c, order, rank: at + (c.id > WORLD ? .5 : TOWN.test(c.title) || countryOf(c) === 'kg' ? 0 : 1)})
  })
  look(names => (names.includes(want) ? 0 : names.some(n => n.startsWith(want)) ? 2 : names.some(n => n.includes(want)) ? 4 : -1))
  const max = want.length < 4 ? 0 : want.length < 8 ? 1 : 2
  if (!found.length && max) look(names => { const least = Math.min(...names.map(n => typos(want, n, max))); return least <= max ? least * 2 : -1 })
  return found.sort((a, b) => a.rank - b.rank || (a.c.id > WORLD ? a.order - b.order : a.c.title.length - b.c.title.length || a.c.id - b.c.id)).slice(0, 20).map(f => f.c)
}
/** Часы Кыргызстана и Казахстана и главный город каждого пояса. */
const CLOCKS: Record<string, number> = {'Asia/Bishkek': 20001, 'Asia/Almaty': 72, 'Asia/Qostanay': 42, 'Asia/Qyzylorda': 46, 'Asia/Aqtobe': 20, 'Asia/Aqtau': 47, 'Asia/Atyrau': 18, 'Asia/Oral': 7}
/** Одни и те же часы телефоны называют по-разному: Asia/Calcutta и Asia/Kolkata. */
const sameName = (zone: string) => { try { return new Intl.DateTimeFormat('en', {timeZone: zone}).resolvedOptions().timeZone } catch { return zone } }
/**
 * Какой город предложить по часам телефона, не спрашивая места: тот, по которому назван пояс, иначе столица, иначе самый большой.
 * Это догадка: человек сам её подтверждает. null: предложить нечего или список ещё не загружен.
 */
export function guessCity(zone = '', cities: City[] = []): City | null {
  const ours = HAND.find(c => c.id === CLOCKS[zone])
  if (ours || !zone.includes('/')) return ours ?? null
  const by = (z?: string) => cities.filter(c => c.zone && c.zone === z), called = plain(zone.split('/').at(-1)!)
  let at = by(zone)
  if (!at.length) { const real = sameName(zone); at = by([...new Set(cities.flatMap(c => c.zone ?? []))].find(z => sameName(z) === real)) }
  return at.find(c => c.names?.some(n => plain(n) === called)) ?? at.find(c => capitalIds.has(c.id)) ?? at[0] ?? null
}
/** Ближайшие к точке города, с расстоянием в километрах. */
export const nearest = (lat: number, lng: number, cities: City[], count: number): {city: City; km: number}[] =>
  cities.map(city => ({city, km: kmBetween(lat, lng, Number(city.lat), Number(city.lng))})).sort((a, b) => a.km - b.km).slice(0, count)
