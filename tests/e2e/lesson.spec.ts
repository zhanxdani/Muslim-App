import {expect, test} from '@playwright/test'
import {LOOKS, saved, seed} from './helpers'

const url = '/urok/purity-02/'
const next = (page: import('@playwright/test').Page) => page.getByRole('button', {name: 'Дальше'})
const card = (page: import('@playwright/test').Page, name: string) => page.getByRole('heading', {level: 2, name})

for (const look of LOOKS) {
  test(`урок целиком: ${look}`, async ({page}) => {
    await seed(page, {look})
    await page.goto(url)
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Четыре обязательных действия омовения')
    await expect(page.getByText('Имам ещё не проверил')).toBeVisible()
    for (const name of ['Умыть лицо', 'Вымыть руки до локтей', 'Провести влажной рукой по голове', 'Вымыть ноги до щиколоток']) {
      await expect(card(page, name)).toBeVisible()
      await next(page).click()
    }
    // неверный ответ: объяснение, и вопрос возвращается в конце
    await page.getByRole('button', {name: 'Умыть лицо'}).click()
    await expect(page.getByRole('status')).toContainText('Не совсем')
    await expect(page.getByRole('status')).toContainText('Полоскать рот в омовении сунна')
    await next(page).click()
    await page.getByRole('button', {name: 'Нет'}).click()
    await expect(page.getByRole('status')).toContainText('Верно')
    await next(page).click()
    await page.getByRole('button', {name: 'В Коране, сура 5, аят 6'}).click()
    await next(page).click()
    await expect(page.getByRole('heading', {name: 'Что не входит в четыре обязательных действия?'})).toBeVisible()
    await page.getByRole('button', {name: 'Прополоскать рот'}).click()
    await next(page).dblclick()
    // конец: источники, ошибка, опыт один раз
    await expect(page.getByRole('heading', {name: 'Урок пройден'})).toBeVisible()
    await expect(page.getByRole('list', {name: 'Источники'})).toContainText('Коран, 5:6')
    await expect(page.getByRole('button', {name: 'Сообщить об ошибке'})).toBeVisible()
    expect(await saved(page)).toMatchObject({xp: 10, at: {}})
    await page.getByRole('link', {name: 'Готово'}).dblclick()
    await expect(page).toHaveURL('/')
    expect((await saved(page)).xp).toBe(10)
  })
}
test('стрелки листают карточки, назад тоже', async ({page}) => {
  await page.goto(url)
  await expect(card(page, 'Умыть лицо')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(card(page, 'Вымыть руки до локтей')).toBeVisible()
  await expect(card(page, 'Вымыть руки до локтей')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(card(page, 'Умыть лицо')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(card(page, 'Умыть лицо')).toBeVisible()
})
test('закрыли на третьей карточке: возврат на третью', async ({page}) => {
  await seed(page, {})
  await page.goto(url)
  await next(page).click()
  await next(page).click()
  await page.getByRole('link', {name: 'Закрыть урок'}).click()
  await expect(page).toHaveURL('/')
  await page.goto(url)
  await expect(card(page, 'Провести влажной рукой по голове')).toBeVisible()
})
test('верный ответ не выдан заранее, второй ответ выбрать нельзя', async ({page}) => {
  await seed(page, {at: {'purity-02': 4}})
  await page.goto(url)
  await expect(next(page)).toBeHidden()
  await page.getByRole('button', {name: 'Прополоскать рот'}).click()
  await expect(page.getByRole('button', {name: 'Умыть лицо'})).toBeDisabled()
})
test('номер урока и карточки копируется для сообщения об ошибке', async ({page, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(url)
  await next(page).click()
  await page.getByRole('button', {name: 'Сообщить об ошибке'}).click()
  await expect(page.getByText('Номер скопирован')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('purity-02, c2')
})
