/** Золото или серебро одной пробы. fineness: доля чистого металла из тысячи. */
export type Lot = {grams: number; fineness: number}
/** lent: должны вам, debts: должны вы. Всё, кроме металла, в тенге. */
export type Have = {money: number; gold: Lot[]; silver: Lot[]; goods: number; lent: number; debts: number}
/** Цена грамма чистого металла в тенге. */
export type Price = {gold: number; silver: number}
/** Числа, которые проверяет имам: нисаб золота и серебра в граммах, проба для нисаба в деньгах, какую часть отдают. */
export type Rules = {gold: number; silver: number; fineness: number; part: number}
export type Metal = {kind: 'gold' | 'silver'; grams: number; of: number}
export type Sum = {
  rows: Record<keyof Have, number>
  /** Что осталось после долгов и нисаб, в тенге. */
  net: number; nisab: number
  /** Чем набрался нисаб: общей суммой или весом металла. null: нисаба нет. */
  by: 'sum' | 'gold' | 'silver' | null
  due: number
  /** Есть только золото или только серебро: тогда сравнивают вес, а не цену. */
  metal: Metal | null
  /** Сколько не хватает до нисаба: в граммах, если меряем вес, иначе в тенге. share: какая часть нисаба уже есть. */
  left: number; share: number
}

const total = (lots: Lot[], one: (l: Lot) => number) => lots.reduce((n, l) => n + one(l), 0)
const cents = (n: number) => Math.round(n * 100) / 100

/** Проба не ниже 500: металла в сплаве не меньше половины, и весь вес считается золотом или серебром. */
export function count(have: Have, price: Price, rules: Rules): Sum {
  const worth = (lots: Lot[], per: number) => total(lots, l => (l.grams * l.fineness * per) / 1000), weight = (lots: Lot[]) => total(lots, l => l.grams)
  const {money, goods, lent, debts} = have, gold = worth(have.gold, price.gold), silver = worth(have.silver, price.silver)
  const cash = money + goods + lent, metals = gold + silver, rest = cash + metals - debts, net = Math.max(0, rest)
  const nisab = Math.round((rules.gold * rules.fineness * price.gold) / 1000)
  // долг сначала закрывают деньгами и товаром, остаток убавляет металл
  const kept = metals ? Math.max(0, 1 - Math.max(0, debts - cash) / metals) : 0
  const grams = {gold: cents(weight(have.gold) * kept), silver: cents(weight(have.silver) * kept)}
  const kind: Metal['kind'] | null = cash <= debts && kept && !(gold && silver) ? (gold ? 'gold' : 'silver') : null
  const metal = kind && {kind, grams: grams[kind], of: rules[kind]}
  const by = metal ? (metal.grams >= metal.of ? metal.kind : null) : net >= nisab ? 'sum' : grams.gold >= rules.gold ? 'gold' : grams.silver >= rules.silver ? 'silver' : null
  const [has, need] = metal ? [metal.grams, metal.of] : [rest, nisab]
  return {
    rows: {money, gold, silver, goods, lent, debts}, net, nisab, by, metal,
    due: by ? Math.ceil(cents(net / rules.part)) : 0,
    left: by ? 0 : cents(need - has), share: by ? 1 : Math.min(1, Math.max(0, has) / need),
  }
}
