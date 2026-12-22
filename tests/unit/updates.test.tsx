// @vitest-environment jsdom
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import {afterEach, beforeEach, expect, test, vi} from 'vitest'

const reload = vi.fn(), postMessage = vi.fn()
let sw: EventTarget, loaded: () => void
beforeEach(() => {
  vi.resetModules(); reload.mockClear(); postMessage.mockClear()
  sw = Object.assign(new EventTarget(), {controller: {}, register: async () => Object.assign(new EventTarget(), {waiting: {postMessage}, update: async () => {}})})
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubGlobal('location', {reload})
  vi.stubGlobal('PerformanceObserver', class { constructor(f: () => void) { loaded = f } observe() {} disconnect() {} })
  Object.defineProperty(navigator, 'serviceWorker', {value: sw, configurable: true})
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); Reflect.deleteProperty(navigator, 'serviceWorker') })

const press = async () => {
  const {UpdateBar, startOffline} = await import('@/ui/Updates')
  render(<UpdateBar />)
  startOffline()
  const button = await waitFor(() => screen.getByRole('button', {name: 'Обновить'}))
  vi.useFakeTimers()
  fireEvent.click(button)
}
// если в этот миг страница что-то загружает, Chrome теряет команду и новая версия не включается
test('команда уходит, когда страница полсекунды ничего не загружает', async () => {
  await press()
  await vi.advanceTimersByTimeAsync(400)
  loaded()
  await vi.advanceTimersByTimeAsync(400)
  expect(postMessage).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(200)
  expect(postMessage).toHaveBeenCalledExactlyOnceWith({type: 'SKIP_WAITING'})
})
test('если загрузка не кончается, команда уходит через три секунды', async () => {
  await press()
  for (let i = 0; i < 11; i++) { await vi.advanceTimersByTimeAsync(260); loaded() }
  expect(postMessage).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(260)
  expect(postMessage).toHaveBeenCalledTimes(1)
})
test('новая версия включилась: страница перезагружается один раз', async () => {
  await press()
  await vi.advanceTimersByTimeAsync(600)
  expect(reload).not.toHaveBeenCalled()
  sw.dispatchEvent(new Event('controllerchange'))
  sw.dispatchEvent(new Event('controllerchange'))
  expect(reload).toHaveBeenCalledTimes(1)
})
