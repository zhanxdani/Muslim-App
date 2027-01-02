import {describe, expect, test} from 'vitest'
import {readFileSync} from 'node:fs'
import {POSES as IDS, PRAYERS, PrayerGuide, type PoseId, type Sex} from '@/content/schema'
import {SEXES, SIZE, solve, tips, type Joints, type V} from '@/ui/stage/figure/body'
import {KEYS, route} from '@/ui/stage/figure/poses'
import {stay} from '@/ui/stage/figure/stay'
import {poseBefore, raises} from '@/ui/stage/Figure'
import {FIGURE_CHECKED, figureShown} from '@/ui/stage/list'

const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const at = (id: PoseId, sex: Sex) => solve(KEYS[sex][id], sex)
const NAVEL = 0.1
/** Самая низкая точка головы: голова почти шар. */
const headLow = (j: Joints) => j.head[1] - SIZE.head

describe.each(SEXES)('позы намаза: %s', sex => {
  test('кости не тянутся: в каждой позе плечо, предплечье, бедро и голень одной длины', () => {
    for (const id of IDS) {
      const j = at(id, sex)
      for (const s of ['right', 'left'] as const) {
        expect(dist(j.hip[s], j.knee[s]), `${id} бедро`).toBeCloseTo(SIZE.thigh, 2)
        expect(dist(j.knee[s], j.ankle[s]), `${id} голень`).toBeCloseTo(SIZE.shin, 2)
        expect(dist(j.shoulder[s], j.elbow[s]), `${id} плечо`).toBeCloseTo(SIZE.upper, 2)
        expect(dist(j.elbow[s], j.wrist[s]), `${id} предплечье`).toBeCloseTo(SIZE.fore, 2)
      }
    }
  })
  test('тело стоит на полу, а не под ним', () => {
    for (const id of IDS) {
      const j = at(id, sex), {toe, ball} = tips(j)
      for (const s of ['right', 'left'] as const) for (const p of [j.knee[s], j.wrist[s], j.elbow[s], toe[s], ball[s], j.ankle[s]]) expect(p[1], id).toBeGreaterThan(0.005)
      expect(headLow(j), id).toBeGreaterThan(-0.015)
    }
  })
  test('стоя ноги прямые, между стопами около четырёх пальцев', () => {
    for (const id of ['takbir', 'qiyam', 'ruku', 'qawma'] as const) {
      const j = at(id, sex)
      for (const s of ['right', 'left'] as const) expect(dist(j.hip[s], j.ankle[s]), id).toBeGreaterThan((SIZE.thigh + SIZE.shin) * 0.975)
      const gap = Math.abs(j.ankle.left[0] - j.ankle.right[0]) - SIZE.footWide
      expect(gap).toBeGreaterThan(0.05)
      expect(gap).toBeLessThan(0.11)
    }
  })
  test('сложенные руки: правая поверх левой', () => {
    const {hand} = tips(at('qiyam', sex))
    expect(hand.right[2]).toBeGreaterThan(hand.left[2] + 0.015)
    expect(Math.abs(hand.right[0] - hand.left[0])).toBeLessThan(0.11)
    expect(Math.abs(hand.right[1] - hand.left[1])).toBeLessThan(0.04)
  })
  test('после поясного поклона человек стоит прямо, руки опущены', () => {
    const j = at('qawma', sex)
    expect(Math.abs(j.neck[2] - j.pelvis[2])).toBeLessThan(0.05)
    for (const s of ['right', 'left'] as const) expect(j.wrist[s][1]).toBeLessThan(j.pelvis[1] + 0.02)
  })
  test('земной поклон: лоб, ладони, колени и пальцы ног на полу, лицо между ладонями', () => {
    const j = at('sujud', sex), {toe, hand} = tips(j)
    expect(headLow(j)).toBeLessThan(0.012)
    // лоб и нос: лицо смотрит вниз, темя чуть вперёд
    expect(j.face[1]).toBeLessThan(-0.85)
    for (const s of ['right', 'left'] as const) {
      expect(j.wrist[s][1]).toBeLessThan(0.07)
      expect(j.palm[s][1]).toBeLessThan(-0.95)
      expect(j.fingers[s][2], 'пальцы рук к кибле').toBeGreaterThan(0.95)
      expect(j.knee[s][1]).toBeLessThan(0.09)
      expect(toe[s][1]).toBeLessThan(0.05)
      expect(j.toes[s][2], 'пальцы ног к кибле').toBeGreaterThan(0.8)
      expect(Math.abs(hand[s][2] - j.head[2])).toBeLessThan(0.12)
    }
    expect(j.head[0]).toBeLessThan(hand.left[0])
    expect(j.head[0]).toBeGreaterThan(hand.right[0])
  })
  test('сидя тело прямое, руки лежат на бёдрах и не держат колени', () => {
    for (const id of ['jalsa', 'qada', 'salam'] as const) {
      const j = at(id, sex), {hand, finger} = tips(j)
      expect(Math.abs(j.neck[2] - j.pelvis[2]), id).toBeLessThan(0.08)
      for (const s of ['right', 'left'] as const) {
        expect(j.palm[s][1], id).toBeLessThan(-0.7)
        // ладонь над бедром: ближе к бедру, чем толщина ноги с одеждой
        const t = Math.max(0, Math.min(1, (hand[s][2] - j.hip[s][2]) / (j.knee[s][2] - j.hip[s][2])))
        const thigh: V = [j.hip[s][0] + (j.knee[s][0] - j.hip[s][0]) * t, j.hip[s][1] + (j.knee[s][1] - j.hip[s][1]) * t, hand[s][2]]
        expect(dist(hand[s], thigh), id).toBeLessThan(0.16)
        expect(finger[s][2], `${id}: пальцы не свисают с колена`).toBeLessThan(j.knee[s][2] + 0.05)
      }
    }
  })
  test('приветствие: голова сначала направо, потом налево', () => {
    const turns = KEYS[sex].salam.turns!
    expect(turns[0]).toBeLessThan(-0.9)
    expect(turns[1]).toBeGreaterThan(0.9)
    // направо у человека, который смотрит на киблу (+z), это в сторону −x
    expect(solve({...KEYS[sex].salam, turn: turns[0]!}, sex).face[0]).toBeLessThan(-0.7)
  })
})

describe('чем мужская поза отличается от женской', () => {
  test('начальный такбир: у мужчины большие пальцы у мочек ушей, у женщины руки на уровне плеч', () => {
    const m = at('takbir', 'male'), f = at('takbir', 'female')
    for (const s of ['right', 'left'] as const) {
      expect(dist(tips(m).thumb[s], [s === 'left' ? SIZE.head : -SIZE.head, m.head[1] - 0.05, m.head[2]])).toBeLessThan(0.06)
      expect(Math.abs(tips(f).hand[s][1] - f.shoulder[s][1])).toBeLessThan(0.05)
      for (const j of [m, f]) { expect(j.palm[s][2], 'ладони к кибле').toBeGreaterThan(0.9); expect(j.fingers[s][1]).toBeGreaterThan(0.9) }
    }
    // голову при такбире не опускают
    expect(Math.abs(m.face[1])).toBeLessThan(0.1)
  })
  test('стояние: у мужчины руки ниже пупка, у женщины на груди', () => {
    const m = at('qiyam', 'male'), f = at('qiyam', 'female')
    expect(tips(m).hand.right[1]).toBeLessThan(m.pelvis[1] + NAVEL)
    expect(tips(f).hand.right[1]).toBeGreaterThan(f.pelvis[1] + 0.26)
    expect(tips(f).hand.right[1]).toBeLessThan(f.shoulder.right[1])
  })
  test('поясной поклон: у мужчины спина и голова на одном уровне и пальцы раздвинуты, у женщины наклон меньше и пальцы вместе', () => {
    const m = at('ruku', 'male'), f = at('ruku', 'female')
    expect(Math.abs(m.neck[1] - m.pelvis[1])).toBeLessThan(0.03)
    expect(Math.abs(m.head[1] - m.pelvis[1])).toBeLessThan(0.04)
    expect(f.neck[1]).toBeGreaterThan(f.pelvis[1] + 0.1)
    expect(KEYS.male.ruku.hand.right.spread).toBeGreaterThan(0.7)
    expect(KEYS.female.ruku.hand.right.spread).toBe(0)
    for (const j of [m, f]) for (const s of ['right', 'left'] as const) expect(dist(tips(j).hand[s], j.knee[s])).toBeLessThan(0.14)
  })
  test('земной поклон: у мужчины локти подняты и отведены, живот не касается бёдер; у женщины тело собрано', () => {
    const m = at('sujud', 'male'), f = at('sujud', 'female')
    for (const s of ['right', 'left'] as const) {
      expect(m.elbow[s][1], 'предплечье не лежит на полу').toBeGreaterThan(0.13)
      expect(Math.abs(m.elbow[s][0]) - Math.abs(m.shoulder[s][0])).toBeGreaterThan(0.08)
      expect(Math.abs(f.elbow[s][0]) - Math.abs(f.shoulder[s][0])).toBeLessThan(0.05)
    }
    /** Просвет между серединой живота и серединой бедра. */
    const gap = (j: Joints) => { const mid = (a: V, b: V, k: number): V => [0, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; return dist(mid(j.pelvis, j.chest, 0.8), mid(j.hip.right, j.knee.right, 0.55)) }
    expect(gap(m)).toBeGreaterThan(0.24)
    expect(gap(f)).toBeLessThan(0.2)
  })
  test('сидение: мужчина сидит на левой стопе, правая стоит на пальцах; женщина сидит на полу, обе стопы справа', () => {
    for (const id of ['jalsa', 'qada', 'salam'] as const) {
      const m = at(id, 'male'), f = at(id, 'female')
      expect(m.sole.left[1], 'левая стопа лежит подошвой вверх').toBeGreaterThan(0.9)
      expect(Math.hypot(m.ankle.left[0] - m.pelvis[0], m.ankle.left[2] - m.pelvis[2])).toBeLessThan(0.14)
      expect(m.foot.right[1], 'правая стопа стоит').toBeLessThan(-0.8)
      expect(m.toes.right[2], 'её пальцы к кибле').toBeGreaterThan(0.8)
      expect(f.pelvis[1]).toBeLessThan(m.pelvis[1] - 0.06)
      // правая сторона у смотрящего на киблу: −x
      expect(tips(f).toe.right[0]).toBeLessThan(-0.15)
      expect(tips(f).toe.left[0]).toBeLessThan(-0.15)
    }
  })
  test('в ташаххуде поднимается только указательный палец правой руки', () => {
    for (const sex of SEXES) {
      expect(KEYS[sex].qada.point).toBe(true)
      for (const id of IDS) if (id !== 'qada') expect(KEYS[sex][id].point ?? false, id).toBe(false)
    }
  })
})

describe('движение из позы в позу', () => {
  const pairs: [PoseId, PoseId][] = [['takbir', 'qiyam'], ['qiyam', 'ruku'], ['ruku', 'qawma'], ['qawma', 'sujud'], ['sujud', 'jalsa'], ['jalsa', 'sujud'], ['sujud', 'qiyam'], ['sujud', 'qada'], ['qada', 'qiyam'], ['qada', 'salam']]
  const walk = (a: PoseId, b: PoseId, sex: Sex, n = 60) => { const r = route(a, b, sex); return Array.from({length: n + 1}, (_, i) => solve(r.at(i / n), sex)) }

  test.each(SEXES)('начинается и кончается в самих позах: %s', sex => {
    for (const [a, b] of pairs) {
      const w = walk(a, b, sex)
      for (const [j, id] of [[w[0]!, a], [w.at(-1)!, b]] as const) { const k = at(id, sex); expect(dist(j.head, k.head), `${a}→${b}`).toBeLessThan(0.002); expect(dist(j.wrist.right, k.wrist.right)).toBeLessThan(0.002) }
    }
  })
  test.each(SEXES)('без рывков и не сквозь пол: %s', sex => {
    for (const [a, b] of pairs) {
      const w = walk(a, b, sex)
      w.forEach((j, i) => {
        for (const s of ['right', 'left'] as const) for (const [p, low] of [[j.knee[s], 0.03], [j.wrist[s], 0.02], [j.elbow[s], 0.02], [tips(j).toe[s], 0.01], [j.ankle[s], 0.03]] as const) expect(p[1], `${a}→${b} ${i}`).toBeGreaterThan(low)
        expect(headLow(j), `${a}→${b} ${i} голова`).toBeGreaterThan(-0.02)
        if (i) for (const k of ['head', 'pelvis'] as const) expect(dist(j[k], w[i - 1]![k]), `${a}→${b} ${i} ${k}`).toBeLessThan(0.08)
        if (i) for (const s of ['right', 'left'] as const) expect(dist(j.wrist[s], w[i - 1]!.wrist[s]), `${a}→${b} ${i} рука`).toBeLessThan(0.1)
      })
    }
  })
  test.each(SEXES)('в земной поклон: сначала колени, потом руки, потом лоб: %s', sex => {
    const w = walk('qawma', 'sujud', sex, 200), first = (f: (j: Joints) => boolean) => w.findIndex(f)
    const knees = first(j => j.knee.right[1] < 0.1), hands = first(j => j.wrist.right[1] < 0.1), head = first(j => headLow(j) < 0.02)
    expect(knees).toBeGreaterThan(0)
    expect(hands).toBeGreaterThan(knees + 5)
    expect(head).toBeGreaterThan(hands + 5)
  })
  test.each(SEXES)('на ноги после земного поклона: лоб, руки, колени, и без опоры руками о пол: %s', sex => {
    const w = walk('sujud', 'qiyam', sex, 200), last = (f: (j: Joints) => boolean) => w.findLastIndex(f)
    const head = last(j => headLow(j) < 0.02), hands = last(j => j.wrist.right[1] < 0.1), knees = last(j => j.knee.right[1] < 0.1)
    expect(hands).toBeGreaterThan(head)
    expect(knees).toBeGreaterThan(hands + 5)
  })
})

describe('фигура на странице', () => {
  test('палец поднимают ровно в тех шагах, где об этом сказано', () => {
    for (const id of PRAYERS) for (const s of PrayerGuide.parse(JSON.parse(readFileSync(`content/prayers/${id}.json`, 'utf8'))).steps) expect(raises(s.id), `${id} ${s.id}`).toBe(s.note.includes('указательный палец'))
  })
  test('в позу приходят из последней другой позы', () => {
    const poses: PoseId[] = ['takbir', 'qiyam', 'qiyam', 'ruku']
    expect(poses.map((_, i) => poseBefore(poses, i))).toEqual([undefined, 'takbir', 'takbir', 'qiyam'])
  })
  test('показ подряд ждёт, пока фигура дойдёт и договорит движением', () => {
    for (const a of IDS) for (const b of IDS) if (a !== b) expect(stay(a, b)).toBeGreaterThan(route(a, b, 'female').seconds + 1)
    expect(stay('sujud', 'qada', true) - stay('sujud', 'qada')).toBeGreaterThan(3)
  })
  test('пока имам не посмотрел фигуру, в открытой сборке её нет', () => {
    expect(figureShown('preview')).toBe(true)
    expect(figureShown('public')).toBe(FIGURE_CHECKED)
  })
})
