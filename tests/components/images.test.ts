import { sampleCorners, separate } from '../../registry/weimo/_internal/image-pixels.ts'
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

for (const engine of [chromium, webkit]) {
  test('图片上传 · 文件选择、剪贴板晚到、双击预览与取消重试 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 390, height: 810 } })
    page.setDefaultTimeout(8000)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          read: () =>
            new Promise((resolve) =>
              document.addEventListener(
                'release-paste',
                () => {
                  resolve([
                    {
                      types: ['image/svg+xml'],
                      getType: async () =>
                        new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'], {
                          type: 'image/svg+xml',
                        }),
                    },
                  ])
                },
                { once: true },
              ),
            ),
        },
      })
    })
    await page.goto((await serve(t, process.cwd())) + '/components/image-uploader/')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const panel = page.locator('[data-state=initial] > div').first()
    await panel.waitFor()
    assert.deepEqual(
      await panel.evaluate((el) => {
        const css = getComputedStyle(el)
        return [css.minHeight, css.borderStyle, css.borderRadius, css.transitionDuration]
      }),
      ['104px', 'dashed', '16px', '0.16s, 0.16s'],
    )
    await button('粘贴图片').click()
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), button('选择文件').click()])
    await picker.setFiles('site/assets/image-view.png')
    const image = page.getByRole('img', { name: 'image-view.png' })
    await image.waitFor()
    await page.evaluate(() => document.dispatchEvent(new Event('release-paste')))
    await image.dblclick()
    const dialog = page.getByRole('dialog', { name: 'image-view.png' })
    await dialog.waitFor()
    await dialog.getByRole('button', { name: '关闭对话框' }).click()
    await dialog.waitFor({ state: 'detached' })
    assert.equal(await image.getAttribute('width'), '640')
    await button('确认图片').click()
    await button('取消上传').click()
    await button('确认图片').click()
    await page.getByText('上传成功').waitFor()
    await button('清除图片').click()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await panel.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  })
}

test('去底色 · 四角均值、容差、羽化、原始透明度与暗色笔画', () => {
  const corners = new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255,
  ])
  assert.deepEqual(sampleCorners(corners, 2, 2, 1), [128, 128, 128])
  assert.deepEqual(sampleCorners(corners, 2, 2), [128, 128, 128])
  const pixels = new Uint8ClampedArray([
    255, 255, 255, 255, 250, 250, 250, 255, 213, 255, 255, 255, 0, 0, 0, 128,
  ])
  const { light, dark } = separate(pixels, [255, 255, 255], 18, 42)
  assert.deepEqual([...light], [255, 255, 255, 0, 250, 250, 250, 0, 213, 255, 255, 146, 0, 0, 0, 128])
  assert.deepEqual([...dark.slice(-4)], [245, 247, 246, 128])
  assert.equal(
    separate(new Uint8ClampedArray([254, 254, 254, 255]), [255, 255, 255], -5, 0).light[3],
    255,
  )
  assert.equal(pixels[3], 255)
})

for (const engine of [chromium, webkit]) {
  test('去底色 · 示例随文档站主题切换，窄屏保持比例 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 320, height: 780 }, colorScheme: 'light' })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/image-cutout/')
    const image = page.getByRole('img', { name: '几何图透明化结果' })
    await image.waitFor()
    const light = await image.getAttribute('src')
    assert.match(light!, /^blob:/)
    await page.getByRole('button', { name: '切换到浅色主题' }).click()
    await page.getByRole('button', { name: '切换到深色主题' }).click()
    await page.waitForFunction(
      (url) => document.querySelector<HTMLImageElement>('img[alt="几何图透明化结果"]')!.src !== url,
      light,
    )
    const box = await image.boundingBox()
    assert(box && Math.abs(box.width - 1.5 * box.height) < 1)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  })
}
