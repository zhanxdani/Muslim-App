/* Луна на сегодняшний вечер. Свет падает с той стороны, где сейчас солнце, поэтому серп получается настоящим. Рукой луну можно немного покачать, фаза при этом не меняется. */
import {CanvasTexture, Group, SRGBColorSpace, ShaderMaterial, Vector3} from 'three'
import {sunSide} from '@/ramadan/moon'
import type {Make} from '../engine'
import {ball, put} from '../kit'

/** Моря на видимой стороне: [долгота, широта, ширина, высота] в долях рисунка. Расположены примерно как на настоящей луне. */
const SEAS = [[0.42, 0.3, 0.085, 0.13], [0.5, 0.33, 0.05, 0.085], [0.55, 0.42, 0.06, 0.09], [0.36, 0.46, 0.075, 0.2], [0.44, 0.62, 0.055, 0.075], [0.6, 0.55, 0.04, 0.07], [0.62, 0.3, 0.03, 0.05]] as const
const PITS = [[0.47, 0.8, 0.018], [0.4, 0.74, 0.01], [0.56, 0.7, 0.012], [0.31, 0.3, 0.012], [0.66, 0.44, 0.011], [0.52, 0.2, 0.01], [0.59, 0.82, 0.009], [0.36, 0.86, 0.012]] as const

function face(light: string, dark: string) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = 1024; c.height = 512
  g.fillStyle = light; g.fillRect(0, 0, 1024, 512)
  g.filter = 'blur(9px)'
  g.fillStyle = dark
  g.globalAlpha = 0.5
  for (const [x, y, w, h] of SEAS) { g.beginPath(); g.ellipse(x * 1024, y * 512, w * 1024, h * 512, 0, 0, 7); g.fill() }
  g.filter = 'blur(2px)'
  for (const [x, y, r] of PITS) {
    g.globalAlpha = 0.32; g.fillStyle = dark; g.beginPath(); g.ellipse(x * 1024, y * 512, r * 1024, r * 1024, 0, 0, 7); g.fill()
    g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x * 1024 - 2, y * 512 - 2, r * 600, r * 600, 0, 0, 7); g.fill()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/* Свой расчёт света: освещённая часть цвета луны, тёмная еле видна сквозь небо, как на плоском рисунке. Граница света стоит на месте, даже когда луну качают. */
const VERT = 'varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const FRAG = 'uniform sampler2D map;uniform vec3 sun;uniform vec3 veil;varying vec2 vUv;varying vec3 vN;void main(){vec3 n=normalize(vN);float lit=smoothstep(-.03,.13,dot(n,sun));vec3 c=texture2D(map,vUv).rgb*(.8+.2*n.z);gl_FragColor=vec4(mix(veil,c,lit),mix(.1,1.,lit));\n#include <colorspace_fragment>\n}'

const moon: Make = (paint, _read, {age = 3}) => {
  const root = new Group(), orb = paint('--orb', '#f7edc9'), [right, near] = sunSide(age)
  const skin = new ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, transparent: true, uniforms: {map: {value: face(`#${orb.getHexString()}`, '#8d7a4a')}, sun: {value: new Vector3(right, 0.06, near).normalize()}, veil: {value: paint('--on', '#fff')}}})
  const body = put(ball(1, 64), skin)
  body.rotation.y = -Math.PI / 2
  root.add(body)
  return {root, lights: [], size: 1.2, view: 14, rule: {free: false, reach: 0.55, tilt: [-0.3, 0.3], level: 0}, sway: 0.1}
}
export default moon
