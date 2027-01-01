import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkImageUploader(page: Page, touch: boolean) {
  const panel = page.locator('[data-state=initial],[data-state=ready]').first()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const file = '测试'.repeat(36) + '.svg'
  const svg = (width: number) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="70"><rect width="40" height="40"/></svg>'
  const select = (width: number) =>
    page
      .locator('input[type=file]')
      .setInputFiles({ name: file, mimeType: 'image/svg+xml', buffer: Buffer.from(svg(width)) })
  const image = page.getByRole('img', { name: file })
  const send = button('确认图片')
  const clear = button('清除图片')
  const zero = () => page.waitForFunction(() => document.body.dataset.live === '0')
  await page.evaluate(() => {
    const add = URL.createObjectURL.bind(URL),
      remove = URL.revokeObjectURL.bind(URL)
    const live = new Set<string>()
    document.body.dataset.live = '0'
    URL.createObjectURL = (blob) => {
      const url = add(blob)
      live.add(url)
      document.body.dataset.live = String(live.size)
      return url
    }
    URL.revokeObjectURL = (url) => {
      live.delete(url)
      document.body.dataset.live = String(live.size)
      remove(url)
    }
  })
  await panel.waitFor()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('not an image') })
  await page.getByRole('alert').waitFor()
  await zero()
  await select(160)
  await image.waitFor()
  assert.equal(await image.getAttribute('width'), '160')
  assert.equal(await page.evaluate(() => document.body.dataset.live), '1')
  const name = page.getByTitle(file)
  assert(
    await name.evaluate(
      (el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis',
    ),
  )
  const a = await name.boundingBox(),
    b = await clear.boundingBox()
  assert(a && b && a.x + a.width <= b.x && b.x + b.width <= page.viewportSize()!.width)
  if (touch) await send.tap()
  else await send.click()
  await button('取消上传').click()
  assert.equal(await page.locator('#aborted').innerText(), '1')
  assert(await image.isVisible())
  await clear.click()
  await zero()
  await select(88)
  await image.waitFor()
  assert.equal(await image.getAttribute('width'), '88')
  await send.click()
  await button('完成最早请求').click()
  assert.equal(await page.locator('output').innerText(), '无结果')
  assert(await button('取消上传').isVisible())
  await button('拒绝最早请求').click()
  await page.getByText('上传失败，请重试').waitFor()
  await button('重试上传').click()
  await button('完成最早请求').click()
  await page.getByText('上传成功').waitFor()
  const result = await page.locator('output').innerText()
  assert.equal(result, '1-' + Buffer.byteLength(svg(88)))
  await send.click()
  await button('外部清除').click()
  await zero()
  assert.equal(await page.locator('#aborted').innerText(), '2')
  await button('拒绝最早请求').click()
  assert.equal(await page.getByRole('alert').count(), 0)
  const transfer = (event: string, selector: string) =>
    page.evaluate(
      ({ event, selector, data }) => {
        const files = new DataTransfer()
        files.items.add(new File([data], 'drop.svg', { type: 'image/svg+xml' }))
        const ev = new Event(event, { bubbles: true, cancelable: true })
        Object.defineProperty(ev, event === 'paste' ? 'clipboardData' : 'dataTransfer', { value: files })
        return document.querySelector(selector)!.dispatchEvent(ev)
      },
      { event, selector, data: svg(92) },
    )
  assert(await transfer('paste', 'textarea'))
  assert.equal(await transfer('paste', 'body'), false)
  await page.getByText('来自剪贴板').waitFor()
  await clear.click()
  await zero()
  await transfer('dragenter', '[data-state=initial]')
  await panel.and(page.locator('[data-drag-over=true]')).waitFor()
  assert.equal(await panel.getAttribute('data-drag-over'), 'true')
  await transfer('drop', '[data-state=initial]')
  await send.waitFor()
  await send.click()
  await button('卸载').click()
  await zero()
  assert.equal(await page.locator('#aborted').innerText(), '3')
  await button('完成最早请求').click()
  assert.equal(await page.locator('output').innerText(), result)
}
