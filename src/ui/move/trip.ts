/* Переход между экранами без снимков браузера: снимок останавливает весь экран, и на телефоне прежняя страница висит, пока он готовится.
   Поверх страницы лежат две пустые плёнки, небо (.mist) и круг (.bloom). По нажатию плёнка закрывает прежнюю страницу, под ней встаёт новая,
   и плёнка уходит. Двигаются только прозрачность и transform, их считает видеочип: движение не замирает, пока собирается страница. */
import {samePage, wayOf, worldOf, type Way} from '../way'

/** tab: вкладки, меню на месте. open: экран без меню раскрывается из точки нажатия. shut: сворачивается в неё. turn: с одного такого экрана на другой. */
export type Trip = 'tab' | 'open' | 'shut' | 'turn'
/** За сколько закрывается прежняя страница, мс. Новую открываем ровно тогда, когда она закрыта. */
const COVER: Record<Trip, number> = {tab: 100, open: 210, shut: 110, turn: 110}
/** Страница так и не пришла: возвращаем прежнюю, мс. */
const GIVE_UP = 4000

let kind: Trip | null = null, way: Way = 'right', heading: string | null = null, back = false
let going = 0, stuck = 0, covering: Animation | undefined
/** Прежний переход больше ничего не откроет. */
const drop = () => { clearTimeout(going); clearTimeout(stuck); if (covering) covering.onfinish = null; covering = undefined }
let spot: {x: number; y: number} | null = null
const heard = new Set<() => void>()
const tell = (to: string | null) => { if (heading !== to) { heading = to; heard.forEach(f => f()) } }
/** Куда человек уже нажал, но страница ещё не открылась. Меню показывает это сразу. */
export const headingNow = () => heading
export const onHeading = (f: () => void) => { heard.add(f); return () => { heard.delete(f) } }

const root = () => document.documentElement
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const film = () => document.querySelector<HTMLElement>('.bloom'), mist = () => document.querySelector<HTMLElement>('.mist')
const seen = (el: HTMLElement) => +getComputedStyle(el).opacity

function hide(el: HTMLElement | null) {
  if (!el) return
  el.getAnimations?.().forEach(a => a.cancel())
  el.removeAttribute('style')
  delete el.dataset.on
  delete el.dataset.stage
}
/** Круг, который из точки x, y достаёт до самого дальнего угла экрана. */
function around(el: HTMLElement, {x, y}: {x: number; y: number}) {
  const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 8
  Object.assign(el.style, {left: `${x - r}px`, top: `${y - r}px`, width: `${2 * r}px`, height: `${2 * r}px`})
  el.dataset.on = ''
}
function cover(to: string): Animation | undefined {
  const el = film(), sky = mist(), ms = COVER[kind!]
  hide(el)
  // плёнка сразу того цвета, что и новая страница: иначе он сменился бы посреди перехода
  if (kind === 'tab') sky?.toggleAttribute('data-home', samePage(to, '/'))
  if (kind === 'tab') return sky?.animate?.([{opacity: seen(sky)}, {opacity: 1}], {duration: ms, fill: 'both'})
  hide(sky)
  if (!el) return
  around(el, spot ?? {x: innerWidth / 2, y: innerHeight * 0.6})
  if (kind === 'shut') el.style.background = getComputedStyle(document.querySelector('.solo,.start') ?? document.body).backgroundColor
  else { const stage = worldOf(to); if (stage) el.dataset.stage = stage }
  return kind === 'open'
    ? el.animate?.([{transform: 'scale(.03)'}, {transform: 'scale(1)'}], {duration: ms, easing: 'cubic-bezier(.35,.5,.45,1)', fill: 'both'})
    : el.animate?.([{opacity: 0}, {opacity: 1}], {duration: ms, easing: 'ease-in', fill: 'both'})
}
function uncover(was: Trip | null) {
  const el = was === 'tab' ? mist() : film()
  if (!el) return
  const run = was === 'tab'
    ? el.animate?.([{opacity: seen(el)}, {opacity: 0}], {duration: 360, easing: 'cubic-bezier(.3,0,.4,1)', fill: 'both'})
    : was === 'shut'
      ? el.animate?.([{transform: 'scale(1)'}, {transform: 'scale(0)'}], {duration: 440, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'both'})
      : el.animate?.([{opacity: 1}, {opacity: 0}], {duration: 260, delay: 50, easing: 'ease-out', fill: 'both'})
  if (!run) return hide(el)
  run.onfinish = () => hide(el)
}
/** Передумал: прежняя страница остаётся. */
export function stay() {
  drop()
  if (!kind) return
  const was = kind
  kind = null
  delete root().dataset.leaving
  tell(null)
  uncover(was === 'shut' ? 'turn' : was)
}
/** Человек нажал ссылку. Закрывает прежнюю страницу и через миг зовёт open. false: анимации не нужны, открывайте сразу. */
export function depart(from: string, to: string, at: {x: number; y: number}, open: () => void, force?: Way): boolean {
  const {dataset} = root()
  dataset.moved = '' // дальше солнце уже на небе, заново оно не встаёт
  back = false
  if (still()) return false
  way = force ?? wayOf(from, to)
  kind = way === 'in' ? 'open' : way === 'out' ? 'shut' : worldOf(to) !== undefined || worldOf(from) !== undefined ? 'turn' : 'tab'
  if (kind === 'open') spot = at
  dataset.leaving = kind
  tell(to)
  drop()
  const run = covering = cover(to), once = () => { clearTimeout(going); if (run) run.onfinish = null; open() }
  if (run) run.onfinish = once
  going = window.setTimeout(once, COVER[kind] + (run ? 200 : 0)) // в спрятанном окне анимации стоят: открываем и без них
  stuck = window.setTimeout(stay, GIVE_UP)
  return true
}
/** Содержимое новой страницы въезжает. Небо не трогаем: оно уже под плёнкой и просто проступает.
   Анимации отдельные, не из таблицы стилей: у блоков бывают свои, и они не должны начаться заново. */
function enter(was: Trip | null) {
  const wide = innerWidth >= 760
  const [blocks, from, id] = was === 'open'
    ? ['.solo>header,.solo .page>*', '0 22px', 'rise-in'] as const
    : was === 'turn'
      ? ['.solo .page>*,main :is(.top,.hero)~*', `${way === 'left' ? '-' : ''}36px 0`, way === 'left' ? 'come-left' : 'come-right'] as const
      : ['main :is(.top,.hero)~*,main :is(.top,.hero)>:not(.back)', `${way === 'left' ? '-' : ''}${wide ? 90 : 46}px 0`, way === 'left' ? 'come-left' : 'come-right'] as const
  document.querySelectorAll(blocks).forEach(el => el.animate?.([{translate: from, opacity: 0}, {opacity: 1, offset: 0.6}, {translate: '0 0', opacity: 1}], {id, duration: 480, delay: was === 'open' ? 40 : 0, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards'}))
}
/** Новая страница встала на место: снимаем плёнку, содержимое въезжает. */
export function arrive() {
  const was = kind
  drop()
  kind = null
  delete root().dataset.leaving
  tell(null)
  // «Назад» телефона уже показал страницу своим движением, второе ни к чему
  if (back || !was || still()) { hide(film()); hide(mist()) }
  else {
    uncover(was)
    if (was !== 'shut') enter(was)
  }
  back = false
}
/** Страницу меняет сам браузер: «назад», «вперёд». */
export const byBrowser = () => { back = true; stay() }
/** Страница вернулась из памяти браузера такой, какой её оставили: плёнок на ней быть не должно. */
export function clean() { kind = null; drop(); delete root().dataset.leaving; hide(film()); hide(mist()); tell(null) }
