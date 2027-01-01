import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkImageViewer(page: Page, touch: boolean) {
  const thumb = page.getByRole('img', { name: '文档预览' })
  await thumb.waitFor()
  const frame = page.locator('figure[aria-haspopup=dialog]').first()
  await page.getByText('等待图片').waitFor()
  const mode = page.getByRole('button', { name: '切换图片展示模式' })
  const radio = (name: string) => page.getByRole('menuitemradio', { name, exact: true })
  const esc = async () => {
    await page.keyboard.press('Escape')
    await page.getByRole('menu').waitFor({ state: 'detached' })
  }
  await page.getByRole('button', { name: '重试' }).click()
  await page.getByRole('img', { name: '修复图' }).waitFor()
  if (touch) await mode.tap()
  else await mode.press('Enter')
  await radio('适应宽度').waitFor()
  assert.equal(await radio('适应宽度').getAttribute('aria-checked'), 'true')
  await radio('适应高度').click()
  const inline = page.locator('figure[data-display-mode]')
  assert.equal(await inline.getAttribute('data-display-mode'), 'fit-height')
  assert.equal(await inline.locator('img').evaluate((el) => el.clientHeight), 156)
  await radio('100%').click()
  await esc()
  assert.equal(await inline.locator('img').evaluate((el) => el.clientWidth), 800)
  const box = (await inline.boundingBox())!
  const move = (x: number, y: number) => page.mouse.move(box.x + x, box.y + y)
  await move(185, 115)
  await page.mouse.down()
  assert.equal(await inline.getAttribute('data-dragging'), 'true')
  await move(94, 53)
  assert.deepEqual(
    await inline.evaluate((el) => [Math.round(el.scrollLeft), Math.round(el.scrollTop)]),
    [91, 62],
  )
  await page.mouse.up()
  assert.equal(await inline.getAttribute('data-dragging'), null)
  if (touch) await frame.press('Enter')
  else await thumb.dblclick()
  const dialog = page.getByRole('dialog', { name: '文档预览' })
  await dialog.waitFor()
  const trigger = dialog.getByRole('button', { name: '切换图片展示模式' })
  await trigger.click()
  await radio('100%').click()
  await dialog.locator('figure[data-display-mode=actual-size]').waitFor()
  await esc()
  assert(await dialog.isVisible())
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  await frame.and(page.locator(':focus')).waitFor()
}
