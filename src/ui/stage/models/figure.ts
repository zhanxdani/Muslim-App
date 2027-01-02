/* Фигура, которая показывает позы намаза. Без черт лица. Одежда считается заново на каждом кадре движения, поэтому ткань идёт за телом. */
import {BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, Matrix4, Mesh, type Material, MeshBasicMaterial, PlaneGeometry, Quaternion, Shape as Flat, ShapeGeometry, SphereGeometry, CapsuleGeometry, Vector3, CanvasTexture} from 'three'
import {POSES, type PoseId} from '@/content/poses'
import type {Sex} from '@/content/schema'
import type {Make, Shot} from '../engine'
import {add, cross, SIDES, SIZE, solve, sub, unit, type Joints, type Key, type Side, type V} from '../figure/body'
import {dress, scarf} from '../figure/cloth'
import {mesher, type Shape} from '../figure/net'
import {pace, QUICK} from '../figure/pace'
import {BEFORE, KEYS, route, type Route} from '../figure/poses'
import {ball, box, clay, put, silk} from '../kit'

/** Шаг сетки ткани, когда фигура стоит. */
const FINE = 0.015
/** Шаг сетки в движении: один на все фигуры, он подстраивается под устройство. */
let quick = QUICK
const v3 = (v: V) => new Vector3(...v)
/** Ставит предмет в точку p: его ось x идёт вдоль x, y вдоль y, z вдоль z. */
const frame = new Matrix4()
function pose(o: Group | Mesh, p: V, x: V, y: V, z: V) { frame.makeBasis(v3(x), v3(y), v3(z)); o.quaternion.setFromRotationMatrix(frame); o.position.set(...p) }
/** Капсула от a до b. */
const Y = new Vector3(0, 1, 0), q = new Quaternion()
function rod(m: Mesh, a: V, b: V) { const d = sub(b, a), l = Math.hypot(...d); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.copy(q.setFromUnitVectors(Y, v3(unit(d)))); m.scale.y = l }

/** Кисть: ладонь, четыре пальца по две фаланги и большой палец. Пальцы вверх по y, ладонь к +z, большой палец к +x. */
function makeHand(skin: Material) {
  const root = new Group(), palm = put(ball(1, 20), skin, 0, 0.046, 0), fingers: {base: Group; tip: Group; x: number}[] = []
  palm.scale.set(0.04, 0.052, 0.021)
  root.add(palm, put(ball(0.024, 16), skin, 0, 0.004, 0))
  for (const [i, x, len, r] of [[0, 0.0265, 0.036, 0.0105], [1, 0.0095, 0.041, 0.011], [2, -0.0085, 0.038, 0.0105], [3, -0.025, 0.03, 0.0095]] as const) {
    const base = new Group(), tip = new Group()
    base.position.set(x, i === 3 ? 0.078 : 0.084, 0)
    base.add(put(new CapsuleGeometry(r, len, 5, 10), skin, 0, len / 2, 0), tip)
    tip.position.y = len
    tip.add(put(new CapsuleGeometry(r * 0.94, len * 0.72, 5, 10), skin, 0, len * 0.36, 0))
    fingers.push({base, tip, x}); root.add(base)
  }
  const thumb = new Group(), end = new Group()
  thumb.position.set(0.027, 0.03, 0.005)
  thumb.add(put(new CapsuleGeometry(0.0135, 0.034, 5, 10), skin, 0, 0.017, 0), end)
  end.position.y = 0.034
  end.add(put(new CapsuleGeometry(0.0118, 0.022, 5, 10), skin, 0, 0.011, 0))
  root.add(thumb)
  return {root, set(curl: number, spread: number, point: number) {
    fingers.forEach(({base, tip, x}, i) => {
      const c = i === 0 ? curl * (1 - point) : curl
      base.rotation.set(c * 1.3 - (i === 0 ? point * 0.72 : 0), 0, -x * (1.5 + spread * 12))
      tip.rotation.x = c * 1.25
    })
    thumb.rotation.set(curl * 0.55, 0, -0.62 - spread * 0.35)
    end.rotation.set(curl * 0.4, 0, 0.34)
  }}
}
/** Стопа: пальцы к +y, подошва к −z (то есть +z смотрит в сторону подъёма), щиколотка в начале. */
function makeFoot(skin: Material, side: Side) {
  const root = new Group(), toes = new Group(), inner = side === 'right' ? 1 : -1
  const part = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number) => { const m = put(ball(r, 20), skin, x, y, z); m.scale.set(sx, sy, sz); return m }
  root.add(part(0.042, 0.9, 1.05, 1, 0, -0.018, -0.034), part(0.04, 0.95, 1.9, 0.8, 0, 0.05, -0.036), part(0.043, 1.08, 1, 0.62, 0, 0.098, -0.046), put(new CapsuleGeometry(0.036, 0.03, 6, 14), skin, 0, 0, 0))
  root.children[3]!.rotation.x = Math.PI / 2
  toes.position.set(0, 0.118, -0.052)
  for (const [x, r, l] of [[0.03, 0.0155, 0.03], [0.0125, 0.0115, 0.032], [-0.0015, 0.0108, 0.029], [-0.0148, 0.0102, 0.025], [-0.0275, 0.0095, 0.019]] as const) toes.add(put(new CapsuleGeometry(r, l, 5, 10), skin, x * inner, l / 2, 0))
  root.add(toes)
  return {root, set(bend: number) { toes.rotation.x = bend * Math.PI / 2 }}
}
/** Поверхность ткани, которую можно пересчитать. */
function makeCloth(skin: Material) {
  const net = mesher(), shape = new BufferGeometry(), mesh = new Mesh(shape, skin)
  mesh.frustumCulled = false
  return {mesh, set(s: Shape, step: number, rough: boolean) {
    const was = shape.getAttribute('position') as BufferAttribute | undefined, {triangles} = net.run(s, step, rough)
    if (was?.array !== net.position) { shape.setAttribute('position', new BufferAttribute(net.position, 3)); shape.setAttribute('normal', new BufferAttribute(net.normal, 3)); shape.setIndex(new BufferAttribute(net.index, 1)) }
    shape.getAttribute('position').needsUpdate = shape.getAttribute('normal').needsUpdate = true
    shape.index!.needsUpdate = true
    shape.setDrawRange(0, triangles * 3)
  }}
}
/** Молитвенный коврик с аркой. Длинной стороной к кибле. */
function makeMat(mat: Color, edge: Color) {
  const root = new Group(), w = 0.72, l = 1.34, z = 0.235, line = clay('#ffd9a0'), deep = clay(mat.clone().lerp(edge, 0.55)), pale = clay(mat.clone().lerp(new Color('#ffd9a0'), 0.3))
  const flat = (s: Flat, skin: Material, y: number) => { const m = new Mesh(new ShapeGeometry(s, 16), skin); m.rotation.set(Math.PI / 2, 0, 0); m.position.set(0, y, z); skin.side = DoubleSide; root.add(m) }
  root.add(put(box(w, 0.014, l), clay(edge), 0, -0.009, z), put(box(w - 0.012, 0.004, l - 0.012), clay(mat), 0, -0.002, z))
  const rect = (a: number, b: number) => { const s = new Flat(); s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); return s }
  const ring = (a: number, b: number, t: number) => { const s = rect(a, b); s.holes.push(rect(a - t, b - t)); return s }
  flat(ring(w / 2 - 0.035, l / 2 - 0.035, 0.009), line, 0.0012)
  flat(ring(w / 2 - 0.085, l / 2 - 0.085, 0.006), line, 0.0012)
  // арка смотрит в сторону киблы: туда, где место земного поклона
  const niche = (k: number, low: number) => { const s = new Flat(), a = 0.2 * k, b = low, t = 0.28; s.moveTo(-a, b); s.lineTo(-a, t); s.bezierCurveTo(-a, t + 0.13 * k, -a * 0.45, t + 0.17 * k, 0, t + 0.25 * k); s.bezierCurveTo(a * 0.45, t + 0.17 * k, a, t + 0.13 * k, a, t); s.lineTo(a, b); s.closePath(); return s }
  flat(niche(1, -0.5), line, 0.0016); flat(niche(0.95, -0.49), deep, 0.002); flat(niche(0.72, -0.44), pale, 0.0024)
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) root.add(put(new ConeGeometry(0.006, 0.035, 5), line, -w / 2 + 0.018 + i * (w - 0.036) / 23, -0.008, z + s * (l / 2 + 0.014)))
  for (const m of root.children.slice(-48)) m.rotation.x = Math.PI / 2
  return root
}
function makeShade(color: Color) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = c.height = 128
  const f = g.createRadialGradient(64, 64, 2, 64, 64, 64)
  f.addColorStop(0, 'rgba(255,255,255,.42)'); f.addColorStop(0.55, 'rgba(255,255,255,.16)'); f.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = f; g.fillRect(0, 0, 128, 128)
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({map: new CanvasTexture(c), color, transparent: true, depthWrite: false}))
  m.rotation.x = -Math.PI / 2
  return m
}

/** С какой стороны поза видна лучше всего и как близко стоять. */
const STAND: Shot = {yaw: 0.44, z: 0.18, size: 1.16, wide: 0.7}, SIT: Shot = {yaw: 0.85, z: 0.16, size: 0.84, wide: 0.82}
const LOOK: Record<PoseId, Shot> = {
  takbir: STAND, qiyam: STAND, qawma: STAND, ruku: {yaw: 1.25, z: 0.16, size: 0.94, wide: 0.86},
  sujud: {yaw: 1.15, z: 0.24, size: 0.76, wide: 0.84}, jalsa: SIT, qada: SIT, salam: {yaw: Math.PI - 0.45, z: 0.1, size: 0.84, wide: 0.7},
}

const figure: Make = (paint, _read, data) => {
  const sex: Sex = data.sex ? 'female' : 'male', man = sex === 'male', keys = KEYS[sex]
  const root = new Group(), body = new Group(), skin = silk(paint('--p-skin', '#e8b48c')), head = silk(paint('--p-head', '#0b7a84')), white = silk(paint('--p-cloth', '#ffffff').lerp(new Color('#b9cbd6'), 0.24)), shade = silk(paint('--p-shade', '#cfe0e4').lerp(new Color('#7f9dac'), 0.35)), hair = silk(paint('--p-hair', '#4a3428'))
  root.add(makeMat(paint('--p-mat', '#ff9a6c'), paint('--p-edge', '#e0673a')), body)
  const dark = makeShade(new Color('#5b1c08'))
  root.add(dark)
  const robe = makeCloth(white), veil = man ? null : makeCloth(head), face = new Group(), neck = new Mesh(new CylinderGeometry(0.05, 0.056, 1, 20), skin)
  body.add(robe.mesh, face)
  // голова: чуть вытянутый шар, без черт лица
  const skull = put(ball(SIZE.head, 40), skin)
  skull.scale.set(0.95, 1.05, 0.98)
  face.add(skull)
  if (man) {
    const cap = put(new SphereGeometry(SIZE.head * 1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), head), back = put(new SphereGeometry(SIZE.head * 1.025, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), hair)
    cap.scale.set(0.97, 1.06, 1); cap.rotation.x = -0.28
    back.scale.set(0.965, 1.05, 1); back.rotation.x = -0.72
    face.add(cap, back)
    for (const s of [-1, 1]) { const ear = put(ball(0.027, 16), skin, s * SIZE.head * 0.95, -0.006, -0.008); ear.scale.set(0.5, 1.15, 0.85); face.add(ear) }
    body.add(neck)
  } else body.add(veil!.mesh)
  const hands = {right: makeHand(skin), left: makeHand(skin)}, feet = {right: makeFoot(skin, 'right'), left: makeFoot(skin, 'left')}, shins = {right: new Mesh(new CylinderGeometry(0.046, 0.056, 1, 20), shade), left: new Mesh(new CylinderGeometry(0.046, 0.056, 1, 20), shade)}
  for (const s of SIDES) { body.add(hands[s].root); if (man) body.add(feet[s].root, shins[s]) }

  root.traverse(o => { if (o instanceof Mesh && o !== dark) { o.receiveShadow = true; o.castShadow = body.getObjectById(o.id) === o } })

  /** Ставит фигуру в положение k. same: тело стоит как стояло, движутся только голова или палец. */
  function stand(k: Key, step: number, same: boolean) {
    const j: Joints = solve(k, sex)
    if (!same) robe.set(dress(j, sex), step, step !== FINE)
    veil?.set(scarf(j), step * 0.85, step !== FINE)
    const side = unit(cross(j.crown, j.face))
    pose(face, j.head, side, unit(cross(j.face, side)), j.face)
    if (man) rod(neck, add(j.neck, j.up, -0.07), add(j.head, j.crown, -0.05))
    for (const s of SIDES) {
      // у левой кисти большой палец с другой стороны: она зеркальная
      const m = s === 'right' ? 1 : -1, x = cross(j.fingers[s], j.palm[s])
      pose(hands[s].root, j.wrist[s], x, j.fingers[s], j.palm[s]); hands[s].root.scale.set(m, 1, 1)
      hands[s].set(j.curl[s], j.spread[s], s === 'right' ? j.raise : 0)
      if (!man) continue
      const up: V = [-j.sole[s][0], -j.sole[s][1], -j.sole[s][2]]
      pose(feet[s].root, j.ankle[s], cross(j.foot[s], up), j.foot[s], up)
      feet[s].set(j.bend[s])
      rod(shins[s], add(j.ankle[s], unit(sub(j.ankle[s], j.knee[s])), 0.005), add(j.knee[s], sub(j.ankle[s], j.knee[s]), 0.35))
    }
    // мягкая тень под телом: стоя под стопами, на полу под всем телом
    const low = 1 - soft((j.pelvis[1] - 0.3) / 0.5), to = Math.max(j.knee.right[2], j.head[1] < 0.3 ? j.head[2] : 0)
    dark.position.set(0, 0.004, -0.24 + low * (to / 2 + 0.1))
    dark.scale.set(0.56 + low * 0.12, 0.5 + low * (0.25 + to), 1)
  }
  /** Кадр для позы. view: 1 спереди, 2 сбоку, 3 сзади, иначе с той стороны, откуда поза понятнее. */
  const lookAt = (p: PoseId, view = 0): Shot => ({...LOOK[p], yaw: [LOOK[p].yaw, 0, Math.PI / 2, Math.PI][view]!})
  /** Поза без движения: в приветствии голова повёрнута направо. */
  const still = (p: PoseId): Key => { const k = keys[p]; return k.turns ? {...k, turn: k.turns[0]!} : k }
  let id = POSES[data.pose ?? 1]!, now = still(id), drawn: {key: Key; step: number} | undefined
  // way: тело идёт в позу id; look: взгляд переходит к другой стороне; act: сколько секунд длится движение в самой позе. from: когда началось, время ставит первый кадр
  let way: {route: Route; from?: number} | undefined, look: {seconds: number; from?: number; was: Shot; to: Shot} | undefined, act: {from?: number} | undefined
  const shot: Shot = lookAt(id, data.view)
  function show(key: Key, step: number) {
    if (drawn?.key === key && drawn.step === step) return
    stand(key, step, !!drawn && drawn.step === step && drawn.key.pelvis === key.pelvis && drawn.key.hand === key.hand)
    drawn = {key, step}
  }
  show(now, FINE)

  /** Что происходит в самой позе: в приветствии голова поворачивается направо, потом налево, в ташаххуде один раз поднимается палец. t: секунды от начала. Ничего, если всё уже сделано. */
  function inside(t: number): Key | undefined {
    const k = keys[id]
    if (k.turns) { const [a, b] = k.turns as [number, number]; return t > 4.2 ? undefined : {...k, turn: t < 2.6 ? a * soft((t - 0.3) / 0.9) : a + (b - a) * soft((t - 2.6) / 1.4)} }
    return !k.point || !data.finger || t > 3.6 ? undefined : {...k, raise: soft((t - 1) / 0.45) - soft((t - 2.9) / 0.45)}
  }
  const ends = (): Key => { const k = keys[id]; return k.turns ? {...k, turn: k.turns.at(-1)!} : k }
  function aimAt(to: Shot, seconds: number) {
    const full = Math.PI * 2, yaw = to.yaw - full * Math.round((to.yaw - shot.yaw) / full)
    look = {seconds, was: {...shot}, to: {...to, yaw}}
  }
  function go(from: PoseId, to: PoseId, start?: Key) {
    way = {route: route(from, to, sex, start)}; act = undefined; id = to
    aimAt(lookAt(to, data.view), way.route.seconds)
  }
  return {
    root, size: LOOK[id].size, rule: {free: true, reach: 0, tilt: [-0.02, 1.25], level: 0.26}, sway: 0, shot, cast: true,
    busy: () => (way || look ? 'way' : act ? 'act' : null),
    tick(time) {
      if (look) {
        const t = Math.min(1, (time - (look.from ??= time)) / look.seconds), e = soft(t)
        for (const n of ['yaw', 'z', 'size', 'wide'] as const) shot[n] = look.was[n] + (look.to[n] - look.was[n]) * e
        if (t >= 1) look = undefined
      }
      if (way) {
        const t = (time - (way.from ??= time)) / way.route.seconds
        if (t < 1) { const from = performance.now(); show(now = way.route.at(t), quick); quick = pace(quick, performance.now() - from) }
        else { way = undefined; act = {}; show(now = keys[id], FINE) }
      } else if (act) {
        const key = inside(time - (act.from ??= time))
        if (!key) act = undefined
        show(now = key ?? ends(), FINE)
      }
    },
    set(next, quiet) {
      if ((next.sex ? 'female' : 'male') !== sex) return false
      const was = data, to = POSES[next.pose ?? 1]!
      data = next
      if (quiet) { id = to; way = look = act = undefined; Object.assign(shot, lookAt(to, next.view)); show(now = still(to), FINE) }
      else if (next.again !== was.again) go(POSES[next.from ?? -1] ?? BEFORE[to], to)
      else if (to !== id) go(id, to, now)
      else if (next.view !== was.view) aimAt(lookAt(to, next.view), 0.9)
      return true
    },
  }
}
const soft = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
export default figure
