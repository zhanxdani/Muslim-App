/* Кааба: чёрное покрывало, золотой пояс и дверь, светлый двор. Людей и надписей на модели нет: буквы на поясе не изображаются, чтобы не подделывать аяты. */
import {Group, TorusGeometry} from 'three'
import type {Make} from '../engine'
import {box, clay, put, tube} from '../kit'

const W = 1, H = 1.12, D = 0.88, FLOOR = 0.03, STEP = 0.07

const kaaba: Make = paint => {
  const root = new Group(), gold = clay(paint('--gold', '#e9b949')), deep = clay('#b98a22'), stone = clay('#efe8d8')
  root.add(put(tube(1.26, 1.3, FLOOR, 72), clay('#e7dfcb'), 0, FLOOR / 2, 0))
  root.add(put(tube(0.98, 0.98, 0.006, 72), clay('#f4eedf'), 0, FLOOR + 0.003, 0))
  root.add(put(box(W + 0.1, STEP, D + 0.1), stone, 0, FLOOR + STEP / 2, 0))
  root.add(put(box(W, H, D), clay('#1c1f24'), 0, FLOOR + STEP + H / 2, 0))
  const belt = FLOOR + STEP + H * 0.72
  root.add(put(box(W + 0.012, 0.1, D + 0.012), gold, 0, belt, 0))
  for (const dy of [-0.066, 0.066]) root.add(put(box(W + 0.016, 0.012, D + 0.016), deep, 0, belt + dy, 0))
  // дверь на передней стене: левее середины и выше земли, как на самой Каабе
  const door = FLOOR + STEP + 0.15 + 0.19
  root.add(put(box(0.25, 0.4, 0.02), deep, -0.2, door, D / 2 + 0.004))
  root.add(put(box(0.2, 0.35, 0.02), gold, -0.2, door, D / 2 + 0.012))
  root.add(put(box(0.008, 0.35, 0.02), deep, -0.2, door, D / 2 + 0.016))
  // низкая полукруглая стена справа от двери
  const wall = put(new TorusGeometry(0.33, 0.035, 10, 36, Math.PI), stone, W / 2 + 0.05, FLOOR + 0.05, 0)
  wall.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
  wall.scale.set(1, 1, 2.2)
  root.add(wall)
  return {root, size: 1.3, lift: 0.56, rule: {free: true, reach: 0, tilt: [0.2, 0.62], level: 0.4}, sway: 0.34}
}
export default kaaba
