/* Мечеть из пейзажа сайта, только объёмная: зал, большой купол, два малых и два минарета. Окна светятся цветом сегодняшнего неба. */
import {Group} from 'three'
import type {Make} from '../engine'
import {arch, ball, box, clay, crescent, lamp, onion, put, tube, turned} from '../kit'

const FLOOR = 0.09

const mosque: Make = paint => {
  const root = new Group(), wall = clay(paint('--wall', '#f6f0e4')), low = clay(paint('--wall-d', '#d9cfbd')), dome = clay(paint('--dome', '#1f9c9c')), tile = clay(paint('--tile', '#1c7f8c')), gold = clay(paint('--gold', '#e9b949')), glow = lamp(paint('--glow', '#ffe3a1'))
  const add = (...m: Parameters<typeof root.add>) => root.add(...m)
  add(put(tube(1.5, 1.56, 0.06, 72), clay(paint('--h2', '#8fbf68')), 0, 0.03, 0))
  add(put(box(0.2, 0.006, 0.62), clay(paint('--road', '#f3e3b4')), 0, 0.063, 0.75))
  add(put(box(1.52, 0.04, 0.9), low, 0, FLOOR - 0.01, 0))
  add(put(box(1.41, 0.44, 0.8), wall, 0, FLOOR + 0.22, 0))
  add(put(box(1.43, 0.034, 0.82), tile, 0, FLOOR + 0.43, 0))
  add(put(box(0.63, 0.6, 0.84), wall, 0, FLOOR + 0.3, 0))
  add(put(box(0.65, 0.034, 0.86), tile, 0, FLOOR + 0.59, 0))
  add(put(tube(0.3, 0.31, 0.09, 48), wall, 0, FLOOR + 0.645, 0))
  add(put(tube(0.305, 0.305, 0.022, 48), tile, 0, FLOOR + 0.68, 0))
  add(put(turned(onion(0.345, 0.58), 48), dome, 0, FLOOR + 0.69, 0))
  add(put(tube(0.007, 0.007, 0.1, 8), gold, 0, FLOOR + 1.3, 0))
  const moon = put(crescent(0.06, 0.014), gold, 0, FLOOR + 1.4, 0)
  moon.rotation.z = Math.PI / 2.6
  add(moon)
  for (const x of [-0.447, 0.447]) {
    add(put(tube(0.158, 0.164, 0.05, 36), wall, x, FLOOR + 0.465, 0))
    add(put(turned(onion(0.172, 0.28), 36), dome, x, FLOOR + 0.49, 0))
    add(put(tube(0.005, 0.005, 0.06, 8), gold, x, FLOOR + 0.79, 0), put(ball(0.013, 12), gold, x, FLOOR + 0.83, 0))
  }
  // вход и окна: арка из плитки, внутри свет
  const front = 0.42
  add(put(arch(0.36, 0.5, 0.02), tile, 0, FLOOR, front), put(arch(0.22, 0.4, 0.02), glow, 0, FLOOR, front + 0.008))
  for (const x of [-0.587, -0.427, 0.427, 0.587]) add(put(arch(0.13, 0.26, 0.02), low, x, FLOOR + 0.07, 0.384), put(arch(0.092, 0.22, 0.02), glow, x, FLOOR + 0.08, 0.39))
  for (const x of [-0.226, -0.113, 0, 0.113, 0.226]) add(put(arch(0.045, 0.085, 0.02), glow, x, FLOOR + 0.455, front - 0.014))
  for (const x of [-0.84, 0.84]) {
    add(put(tube(0.056, 0.064, 0.98, 24), wall, x, FLOOR + 0.49, 0))
    for (const y of [0.33, 0.65]) add(put(tube(0.063, 0.063, 0.04, 24), tile, x, FLOOR + y, 0))
    add(put(tube(0.1, 0.06, 0.045, 24), wall, x, FLOOR + 0.98, 0), put(tube(0.1, 0.1, 0.014, 24), tile, x, FLOOR + 1.008, 0))
    add(put(tube(0.04, 0.04, 0.12, 16), wall, x, FLOOR + 1.07, 0), put(arch(0.022, 0.07, 0.01), glow, x, FLOOR + 1.03, 0.036))
    add(put(turned(onion(0.062, 0.2), 20), dome, x, FLOOR + 1.13, 0))
    add(put(tube(0.004, 0.004, 0.06, 8), gold, x, FLOOR + 1.35, 0), put(ball(0.012, 12), gold, x, FLOOR + 1.385, 0))
  }
  const spruce = clay(paint('--spruce', '#2f7d5b')), trunk = clay(paint('--trunk', '#8a5a3c'))
  for (const [x, z, s] of [[-1.16, -0.5, 1], [1.2, -0.42, 0.82], [-1.25, 0.35, 0.7], [1.08, 0.62, 0.62]] as const) {
    add(put(tube(0.02 * s, 0.024 * s, 0.1 * s, 8), trunk, x, 0.06 + 0.05 * s, z))
    for (const [k, y] of [[1, 0.2], [0.78, 0.36], [0.54, 0.5]] as const) add(put(tube(0, 0.15 * s * k, 0.26 * s, 14), spruce, x, 0.06 + y * s, z))
  }
  return {root, size: 1.5, lift: 0.6, rule: {free: true, reach: 0, tilt: [0.12, 0.55], level: 0.26}, sway: 0.36}
}
export default mosque
