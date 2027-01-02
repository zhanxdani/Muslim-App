/* Стенд для объёмных моделей. Рисует модель цветами страницы, даёт повернуть её рукой и не тратит заряд, когда модель стоит или её не видно. */
import {AmbientLight, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, type Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, type Texture, WebGLRenderer} from 'three'
import {parse} from './tone'
import {coast, home, push, resting, type Rule, still} from './turn'

/** Цвет страницы по имени переменной, например --dome. spare: если переменной нет. */
export type Paint = (name: string, spare: string) => Color
/** Число со страницы, например --lit: насколько светятся окна. */
export type Read = (name: string, spare: number) => number
/** Кадр живой модели: откуда на неё смотреть (поворот), где середина вдоль модели, сколько должно поместиться вверх и вбок от середины. Пол всегда на одной высоте кадра: модель опускается, а земля под ней стоит. Модель меняет кадр сама, пока движется. */
export type Shot = {yaw: number; z: number; size: number; wide: number}
/** Где в кадре пол: 0 посередине, 1 у нижнего края. */
const FLOOR = 0.62
/** Готовая модель. size: радиус, в который она помещается; lift: высота её середины; lights: свой свет вместо обычного, он не поворачивается вместе с моделью; shade: ширина тени под ней; sway: размах покачивания; tick: движение по времени. shot: свой кадр. cast: предметы бросают тень друг на друга. busy: модель сейчас движется: идёт в другое положение (way) или что-то делает в этом (act). set: новые числа без пересборки; false, если так не получится. */
export type Made = {root: Object3D; size: number; lift?: number; rule: Rule; lights?: Object3D[]; shade?: number; sway?: number; view?: number; tick?: (time: number) => void; shot?: Shot; cast?: boolean; busy?: () => 'way' | 'act' | null; set?: (data: Record<string, number>, quiet: boolean) => boolean}
export type Make = (paint: Paint, read: Read, data: Record<string, number>) => Made
type Opts = {quiet: boolean; data: Record<string, number>; ready: () => void; used: () => void; lost: () => void}

function scrap(o: Object3D) {
  o.traverse(x => {
    const m = x as Mesh
    m.geometry?.dispose()
    for (const skin of [m.material].flat()) if (skin) {
      const own = skin as unknown as {map?: Texture | null; uniforms?: {map?: {value?: Texture}}}
      own.map?.dispose(); own.uniforms?.map?.value?.dispose(); skin.dispose()
    }
  })
}
/** Мягкая тень под моделью. */
function blob(width: number, color: Color) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = c.height = 128
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  fade.addColorStop(0, 'rgba(255,255,255,.34)'); fade.addColorStop(0.6, 'rgba(255,255,255,.12)'); fade.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = fade; g.fillRect(0, 0, 128, 128)
  const m = new Mesh(new PlaneGeometry(width, width), new MeshBasicMaterial({map: new CanvasTexture(c), color, transparent: true, depthWrite: false}))
  m.rotation.x = -Math.PI / 2
  return m
}

/** off: уборка. set: новые числа для модели. */
export type Mounted = {off: () => void; set: (data: Record<string, number>) => void}
/** Ставит модель в рамку box и рисует её на canvas. Бросает ошибку, если устройство не рисует объём. */
export function mount(box: HTMLElement, canvas: HTMLCanvasElement, make: Make, {quiet, data: given, ready, used, lost: fell}: Opts): Mounted {
  const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 0.1, 60), pivot = new Group(), lights = new Group()
  scene.add(pivot, lights)
  const probe = document.createElement('i')
  probe.hidden = true
  box.append(probe)
  const paint: Paint = (name, spare) => {
    if (!name.startsWith('--')) return new Color(name)
    probe.style.color = `var(${name}, ${spare})`
    const rgb = parse(getComputedStyle(probe).color)
    return rgb ? new Color().setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace) : new Color(spare)
  }
  const read: Read = (name, spare) => { const n = parseFloat(getComputedStyle(box).getPropertyValue(name)); return Number.isFinite(n) ? n : spare }

  let made: Made, turn = still(), rule: Rule, data = given
  function build(keep = false) {
    if (made) { scrap(pivot); pivot.clear(); lights.clear() }
    made = make(paint, read, data)
    rule = made.rule
    if (!keep) turn = still(0, rule.level)
    made.root.position.y = -(made.lift ?? 0)
    renderer.shadowMap.enabled = !!made.cast
    renderer.shadowMap.type = PCFShadowMap
    pivot.add(made.root)
    if (made.shade) { const s = blob(made.shade, paint('--h3', '#1d3b2c')); s.position.y = -(made.lift ?? 0) + 0.002; pivot.add(s) }
    if (made.lights) for (const l of made.lights) lights.add(l)
    else {
      const night = read('--lit', 0), key = new DirectionalLight('#fff', 1.75 - night * 0.35), back = new DirectionalLight(paint('--halo', '#ffe7a3'), 0.6)
      key.position.set(-3.2, 4.4, 5)
      back.position.set(4, 2.5, -4)
      if (made.cast) {
        key.castShadow = true
        key.shadow.mapSize.set(1024, 1024)
        key.shadow.radius = 5
        key.shadow.normalBias = 0.02
        key.shadow.bias = -0.0006
        key.shadow.intensity = 0.5
        Object.assign(key.shadow.camera, {left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: 2, far: 12})
      }
      lights.add(new HemisphereLight(paint('--s2', '#bfe3f2').lerp(new Color('#fff'), 0.55), paint('--h2', '#7fa65e'), 1), new AmbientLight('#fff', 0.5), key, back)
    }
    fit()
  }
  function fit() {
    const w = box.clientWidth || 1, h = box.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.fov = made.view ?? 24
    camera.aspect = w / h
    aim()
    camera.updateProjectionMatrix()
    wake()
  }
  /** Ставит камеру так, чтобы модель поместилась целиком. */
  function aim() {
    const half = camera.fov * Math.PI / 360
    const s = made.shot, tall = s ? Math.max(s.size, s.wide / camera.aspect) : made.size / Math.min(1, camera.aspect)
    camera.position.set(0, 0, tall / Math.sin(half))
    if (s) made.root.position.set(0, -FLOOR * tall, -s.z)
  }

  let raf = 0, last = 0, seen = true, held = false, first = true, gone = false, lost = false, x = 0, y = 0, at = 0
  const t0 = performance.now()
  // сама по себе модель движется, только если ей есть чем: качанием или своим движением
  const idle = () => !quiet && ((made.sway ?? 0.3) !== 0 || (!!made.tick && !made.busy))
  const moving = () => held || !resting(turn, rule) || idle() || !!made.busy?.()
  function frame(now: number) {
    raf = 0
    if (gone || lost) return
    const dt = (now - last) / 1000
    if (!held) turn = coast(turn, dt, rule)
    last = now
    const time = (now - t0) / 1000
    if (!quiet) made.tick?.(time)
    // модель переходит к другому положению: и смотреть на неё снова с лучшей стороны
    if (made.shot) { if (!held && made.busy?.() === 'way') turn = home(turn, dt); aim() }
    pivot.rotation.set(turn.pitch, (made.shot?.yaw ?? 0) + turn.yaw + (quiet ? 0 : Math.sin(time * 0.55) * (made.sway ?? 0.3)), 0)
    renderer.render(scene, camera)
    if (first) { first = false; ready() }
    if (seen && !document.hidden && moving()) raf = requestAnimationFrame(frame)
  }
  function wake() { if (!raf && !gone && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame) } }

  const down = (e: PointerEvent) => { if (e.button) return; held = true; x = e.clientX; y = e.clientY; at = e.timeStamp; box.setPointerCapture?.(e.pointerId); box.dataset.held = ''; wake() }
  const move = (e: PointerEvent) => {
    if (!held) return
    const k = 3.6 / Math.max(box.clientWidth, 120)
    turn = push(turn, (e.clientX - x) * k, (e.clientY - y) * k, (e.timeStamp - at) / 1000, rule)
    x = e.clientX; y = e.clientY; at = e.timeStamp
    used(); wake()
  }
  const up = () => { if (held) { held = false; delete box.dataset.held; wake() } }
  // объём пропал: на место модели возвращается рисунок, пока браузер его не вернёт
  const dead = (e: Event) => { e.preventDefault(); lost = true; fell() }
  const alive = () => { lost = false; first = true; build(true) }
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move)
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) box.addEventListener(n, up)
  canvas.addEventListener('webglcontextlost', dead); canvas.addEventListener('webglcontextrestored', alive)
  document.addEventListener('visibilitychange', wake)
  const size = new ResizeObserver(fit), sight = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; wake() })
  // небо и вид меняют цвета страницы: модель перекрашивается сразу и ещё раз, когда цвета дотекут
  let later = 0
  const looks = new MutationObserver(() => { build(true); clearTimeout(later); later = window.setTimeout(() => !gone && build(true), 1800) })
  const off = () => {
    gone = true
    cancelAnimationFrame(raf); clearTimeout(later)
    size.disconnect(); sight.disconnect(); looks.disconnect()
    box.removeEventListener('pointerdown', down); box.removeEventListener('pointermove', move)
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) box.removeEventListener(n, up)
    canvas.removeEventListener('webglcontextlost', dead); canvas.removeEventListener('webglcontextrestored', alive)
    document.removeEventListener('visibilitychange', wake)
    scrap(pivot); probe.remove(); renderer.dispose(); renderer.forceContextLoss()
  }
  // если модель не собралась, за собой убираем всё и отдаём ошибку: на странице останется рисунок
  try { build() } catch (e) { off(); throw e }
  size.observe(box); sight.observe(box)
  looks.observe(document.documentElement, {attributes: true, attributeFilter: ['data-sky', 'data-look']})
  return {off, set(next) {
    data = next
    if (gone || lost) return
    if (!made.set?.(next, quiet)) build(true)
    else if (quiet) turn = still(0, rule.level)
    wake()
  }}
}
