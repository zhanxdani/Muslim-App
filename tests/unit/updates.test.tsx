// @vitest-environment jsdom
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, beforeEach, expect, test, vi} from 'vitest'

const NOW = 'mk000000', NEXT = 'mk100000', PAST = 'mj000000'
const at = (build: string) => async () => Response.json({build})
let site = at(NOW)
const reload = vi.fn(), ask = vi.fn(), say = vi.fn()
let sw: EventTarget, reg: EventTarget & {installing?: object; waiting?: object}, over: AbortController
/** Страница живёт столько же, сколько тест: её слушатели снимаются вместе с ним. */
const short = (to: EventTarget) => { const add = to.addEventListener.bind(to), {signal} = over; vi.spyOn(to, 'addEventListener').mockImplementation((type: string, f: unknown, o?: unknown) => add(type, f as EventListener, {...(typeof o === 'object' ? o : {capture: !!o}), signal})) }
beforeEach(() => {
  vi.resetModules(); vi.useFakeTimers()
  over = new AbortController(); short(document); short(window)
  for (const f of [reload, ask, say]) f.mockClear()
  reg = Object.assign(new EventTarget(), {active: {postMessage: ask}})
  sw = Object.assign(new EventTarget(), {ready: Promise.resolve(reg), controller: {postMessage: say}, register: async () => reg})
  vi.stubEnv('NODE_ENV', 'production'); vi.stubEnv('BUILD', NOW)
  vi.stubGlobal('location', {reload, origin: 'https://put.example', pathname: '/', href: 'https://put.example/'})
  site = at(NOW); vi.stubGlobal('fetch', vi.fn(() => site()))
  Object.defineProperty(navigator, 'serviceWorker', {value: sw, configurable: true})
  sessionStorage.clear()
})
afterEach(() => { cleanup(); over.abort(); vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); Reflect.deleteProperty(navigator, 'serviceWorker') })

const open = async (menu = true) => {
  render(<div className={menu ? 'shell' : 'lesson'}><a href="https://put.example/namaz/">Намаз</a></div>)
  const {startUpdates} = await import('@/ui/Updates')
  startUpdates()
  await vi.advanceTimersByTimeAsync(0)
}
const settle = () => vi.advanceTimersByTimeAsync(20)
const hear = (data: object) => sw.dispatchEvent(new MessageEvent('message', {data}))
const comeBack = () => document.dispatchEvent(new Event('visibilitychange'))

/** На сайт выложили другую сборку, и страница об этом спросила. */
const look = async (build: string) => { site = at(build); window.dispatchEvent(new Event('online')); await settle() }

test('вышла новая версия, а человек ещё ничего не тронул: страница открывается заново один раз', async () => {
  await open()
  await look(NEXT)
  await look(NEXT)
  comeBack()
  await settle()
  expect(reload).toHaveBeenCalledTimes(1)
})
test('страница пришла из запаса и оказалась старой: узнаём об этом сразу после открытия', async () => {
  site = at(NEXT)
  await open()
  expect(reload).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1_500)
  expect(reload).toHaveBeenCalledTimes(1)
})
test('новая версия приходит и там, где запаса не бывает: в браузере без этой возможности', async () => {
  Reflect.deleteProperty(navigator, 'serviceWorker')
  await open()
  await look(NEXT)
  expect(reload).toHaveBeenCalledTimes(1)
})
test('та же или более старая версия, нет сети, закончился доступ: страницу не трогаем', async () => {
  await open()
  await look(NOW)
  await look(PAST)
  site = async () => { throw new TypeError('нет сети') }
  comeBack()
  await settle()
  site = async () => new Response('Закрытый показ', {status: 401})
  comeBack()
  await settle()
  expect(reload).not.toHaveBeenCalled()
  await look(NEXT)
  expect(reload).toHaveBeenCalledTimes(1)
})
test('человек уже взялся за страницу: ждём, пока он вернётся к ней в другой раз', async () => {
  await open()
  fireEvent.pointerDown(document.body)
  await look(NEXT)
  expect(reload).not.toHaveBeenCalled()
  comeBack()
  await settle()
  expect(reload).toHaveBeenCalledTimes(1)
})
test('пока узнавали версию, человек взялся за страницу: не перезагружаем', async () => {
  await open()
  site = at(NEXT)
  window.dispatchEvent(new Event('online'))
  fireEvent.pointerDown(document.body)
  await settle()
  expect(reload).not.toHaveBeenCalled()
})
test('урок и намаз не прерываются', async () => {
  await open(false)
  await look(NEXT)
  comeBack()
  await settle()
  expect(reload).not.toHaveBeenCalled()
})
test('следующая страница после выхода новой версии открывается целиком', async () => {
  await open()
  const link = screen.getByRole('link')
  link.addEventListener('click', e => e.preventDefault(), {once: true})
  fireEvent.pointerDown(link); fireEvent.click(link)
  expect(location.href).toBe('https://put.example/')
  await look(NEXT)
  expect(fireEvent.click(link)).toBe(false)
  expect(location.href).toBe('https://put.example/namaz/')
})
test('страница сразу называет свою сборку, а запас просит позже и пока он не полон', async () => {
  await open()
  expect(say).toHaveBeenCalledExactlyOnceWith({build: NOW})
  expect(ask).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1_500)
  expect(ask).toHaveBeenCalledExactlyOnceWith({build: NOW, fill: true})
  hear({build: PAST, full: true}) // это о запасе другой вкладки
  await vi.advanceTimersByTimeAsync(30_000)
  expect(ask).toHaveBeenCalledTimes(2)
  hear({build: NOW, full: true})
  comeBack()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(ask).toHaveBeenCalledTimes(2)
})
test('служба только что включилась: запас просим у неё вскоре, а не через полминуты', async () => {
  await open()
  await vi.advanceTimersByTimeAsync(5_000)
  ask.mockClear()
  sw.dispatchEvent(new Event('controllerchange'))
  await vi.advanceTimersByTimeAsync(1_500)
  expect(ask).toHaveBeenCalledTimes(1)
})
test('страница устарела: запас для неё больше не качаем', async () => {
  await open(false)
  await look(NEXT)
  ask.mockClear()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(ask).not.toHaveBeenCalled()
})

const card = async (answer: () => Promise<Response>) => {
  site = answer as typeof site
  const {UpdateCard} = await import('@/ui/UpdateCard')
  render(<UpdateCard />)
  fireEvent.click(screen.getByRole('button', {name: 'Проверить обновление'}))
  await act(settle)
}
test('кнопка в профиле: новая версия открывается', async () => {
  await card(async () => Response.json({build: NEXT}))
  expect(reload).toHaveBeenCalledTimes(1)
})
test('кнопка в профиле: версия последняя, связи нет, доступ закончился', async () => {
  await card(async () => Response.json({build: NOW}))
  expect(screen.getByRole('status').textContent).toBe('У вас последняя версия.')
  cleanup()
  await card(async () => { throw new TypeError('нет сети') })
  expect(screen.getByRole('status').textContent).toContain('нет связи')
  expect(reload).not.toHaveBeenCalled()
  cleanup()
  await card(async () => new Response('Закрытый показ', {status: 401}))
  expect(reload).toHaveBeenCalledTimes(1)
})
test('команда включиться повторяется, пока новая версия не включится', async () => {
  const push = vi.fn(), worker = {state: 'installing', postMessage: push}
  await open()
  reg.installing = worker
  reg.dispatchEvent(new Event('updatefound'))
  await vi.advanceTimersByTimeAsync(1_000)
  expect(push).not.toHaveBeenCalled()
  worker.state = 'installed'
  await vi.advanceTimersByTimeAsync(3_000)
  expect(push.mock.calls).toEqual([1, 2, 3].map(() => [{type: 'SKIP_WAITING'}]))
  worker.state = 'activated'
  await vi.advanceTimersByTimeAsync(5_000)
  expect(push).toHaveBeenCalledTimes(3)
})
