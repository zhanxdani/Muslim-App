/* Коран на подставке, каким его видит читающий. На страницах нет букв: текст Корана не изображается приблизительно. */
import {Group} from 'three'
import type {Make} from '../engine'
import {box, clay, put, tube} from '../kit'

/** Наклон створок подставки и страниц. */
const LEAN = 0.62

const rehal: Make = paint => {
  const root = new Group(), wood = clay('#a8683a'), dark = clay('#7c4826'), cover = clay(paint('--dome', '#1f9c9c')), page = clay('#fbf5e3'), gold = clay(paint('--gold', '#e9b949'))
  root.add(put(tube(1.12, 1.16, 0.04, 64), clay(paint('--tile', '#1c7f8c')), 0, 0.02, 0), put(tube(0.94, 0.94, 0.008, 64), clay(paint('--wall', '#f6f0e4')), 0, 0.044, 0), put(tube(0.86, 0.86, 0.008, 64), clay(paint('--tile', '#1c7f8c')), 0, 0.048, 0))
  for (const side of [-1, 1]) {
    // створка подставки: идёт от пола на одной стороне к верху на другой
    const leaf = new Group(), board = put(box(1.5, 0.05, 0.86), wood), rim = put(box(1.5, 0.052, 0.06), dark, 0, 0, 0.4), rim2 = put(box(1.5, 0.052, 0.06), dark, 0, 0, -0.4)
    leaf.add(board, rim, rim2)
    leaf.position.set(0, 0.52, side * 0.005)
    leaf.rotation.z = side * LEAN
    root.add(leaf)
    // половина раскрытой книги лежит на верхней части створки
    const half = new Group()
    half.add(put(box(0.62, 0.02, 0.8), cover, 0.33, 0.036, 0), put(box(0.58, 0.07, 0.74), page, 0.33, 0.08, 0))
    for (const [w, d, x, z] of [[0.46, 0.012, 0.33, 0.3], [0.46, 0.012, 0.33, -0.3], [0.012, 0.612, 0.1, 0], [0.012, 0.612, 0.56, 0]] as const) half.add(put(box(w, 0.004, d), gold, x, 0.117, z))
    half.position.set(0, 0.52, 0)
    half.rotation.z = side * LEAN
    half.scale.x = side
    root.add(half)
  }
  root.add(put(box(0.035, 0.012, 0.5), clay('#c0392b'), 0, 0.5, 0.52))
  root.rotation.y = 0
  return {root, size: 1.2, lift: 0.56, rule: {free: true, reach: 0, tilt: [0.25, 0.85], level: 0.6}, sway: 0.3}
}
export default rehal
