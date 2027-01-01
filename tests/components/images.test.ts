import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'

for (const engine of [chromium, webkit]) {
  test('图片查看 · 预览、空态、重试、弹层与拖动取消 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1150, height: 800 } })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/image-viewer/')
    const preview = page.getByRole('img', { name: '示例文档' })
    await preview.waitFor()
    await page.getByText('等待上传图片').waitFor()
    const retry = page.getByRole('button', { name: '重试' })
    await retry.click()
    await retry.waitFor()
    await preview.dblclick()
    const dialog = page.getByRole('dialog', { name: '示例文档' })
    await dialog.waitFor()
    const frame = dialog.locator('figure')
    assert.equal(await frame.getAttribute('data-display-mode'), 'fit-width')
    assert.deepEqual(
      await frame.evaluate((el: HTMLElement) => [
        el.offsetLeft,
        el.offsetTop,
        el.clientWidth,
        el.querySelector('img')!.clientWidth,
      ]),
      [0, 0, 1102, 1078],
    )
    assert.equal(await dialog.evaluate((el) => getComputedStyle(el).animationDuration), '0.16s')
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    await page.setViewportSize({ width: 390, height: 800 })
    const mode = page.getByRole('button', { name: '切换图片展示模式' })
    await mode.click()
    await page.getByRole('menuitemradio', { name: '100%' }).click()
    await page.keyboard.press('Escape')
    const actual = page.locator('figure[data-display-mode=actual-size]')
    await actual.scrollIntoViewIfNeeded()
    await actual.evaluate((el) =>
      el.addEventListener(
        'gotpointercapture',
        (event) => {
          el.dispatchEvent(
            new PointerEvent('pointercancel', {
              bubbles: true,
              pointerId: (event as PointerEvent).pointerId,
            }),
          )
        },
        { once: true },
      ),
    )
    await actual.hover()
    await page.mouse.down()
    const pt = await actual.boundingBox()
    await page.mouse.move(pt!.x + 30, pt!.y + 30)
    await page.mouse.up()
    assert.equal(await actual.getAttribute('data-dragging'), null)
    assert.equal(await actual.evaluate((el) => el.scrollLeft), 0)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('figure[aria-haspopup=dialog]').press('Enter')
    await dialog.waitFor()
    assert.equal(await dialog.evaluate((el) => getComputedStyle(el).animationName), 'none')
  })
}
