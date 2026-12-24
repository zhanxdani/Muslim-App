/* Фонарь, который зажигают в рамадан: медная оправа, тёплый свет внутри. Огонь слегка дрожит. */
import {Group, type MeshBasicMaterial, TorusGeometry} from 'three'
import type {Make} from '../engine'
import {ball, clay, lamp, put, tube, turned} from '../kit'

const lantern: Make = paint => {
  const root = new Group(), metal = clay(paint('--gold', '#e9b949')), deep = clay('#b98a22'), glass = lamp('#ffd27a'), tint = clay(paint('--tile', '#1c7f8c'))
  root.add(put(tube(0.78, 0.82, 0.04, 56), clay(paint('--wall', '#f6f0e4')), 0, 0.02, 0))
  root.add(put(turned([[0.36, 0], [0.4, 0.04], [0.3, 0.1], [0.34, 0.16]], 6, 12), deep, 0, 0.04, 0))
  root.add(put(tube(0.36, 0.3, 0.9, 6), glass, 0, 0.65, 0))
  // оправа: шесть стоек, пояса сверху и снизу
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6, bar = put(tube(0.02, 0.02, 0.92, 6), metal, Math.sin(a) * 0.335, 0.65, Math.cos(a) * 0.335)
    bar.rotation.set(Math.cos(a) * 0.066, 0, -Math.sin(a) * 0.066)
    root.add(bar)
  }
  root.add(put(tube(0.33, 0.33, 0.07, 6), tint, 0, 0.26, 0), put(tube(0.385, 0.375, 0.07, 6), tint, 0, 1.04, 0))
  root.add(put(tube(0.42, 0.42, 0.03, 6), metal, 0, 1.11, 0))
  root.add(put(turned([[0.4, 0], [0.37, 0.1], [0.26, 0.24], [0.13, 0.36], [0.06, 0.46], [0.05, 0.52]], 6, 16), metal, 0, 1.12, 0))
  root.add(put(ball(0.06, 16), deep, 0, 1.68, 0))
  const ring = put(new TorusGeometry(0.1, 0.016, 8, 28), metal, 0, 1.83, 0)
  root.add(ring)
  const flame = put(ball(0.1, 20), lamp('#fff6d6'), 0, 0.5, 0)
  flame.scale.set(1, 1.5, 1)
  root.add(flame)
  const warm = glass.color.clone()
  return {
    root, size: 1.2, lift: 0.96, view: 22, rule: {free: true, reach: 0, tilt: [0.05, 0.45], level: 0.16}, sway: 0.4,
    tick: time => { (glass as MeshBasicMaterial).color.copy(warm).multiplyScalar(0.94 + 0.04 * Math.sin(time * 6.3) + 0.03 * Math.sin(time * 14.1)); flame.scale.y = 1.5 + 0.12 * Math.sin(time * 9.7) },
  }
}
export default lantern
