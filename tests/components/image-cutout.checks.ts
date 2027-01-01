import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import type { Page } from 'playwright'

export async function checkImageCutout(page: Page, touch: boolean) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const main = page.getByRole('img', { name: '主图' })
  const secondary = page.getByRole('img', { name: '副图' })
  const counts = () =>
    page.evaluate(() => [Number(document.body.dataset.live), Number(document.body.dataset.encoded)])
  await page.evaluate(() => {
    const add = URL.createObjectURL.bind(URL),
      remove = URL.revokeObjectURL.bind(URL)
    const live = new Set<string>()
    let encoded = 0
    const original = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (...args) {
      document.body.dataset.encoded = String(++encoded)
      original.apply(this, args)
    }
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
  const pixels = () =>
    main.evaluate(async (image: HTMLImageElement) => {
      await image.decode()
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')!
      context.drawImage(image, 0, 0)
      return [context.getImageData(0, 0, 1, 1).data[3], ...context.getImageData(32, 24, 1, 1).data]
    })
  await button('挂载').click()
  await page.getByText('image/png 64 48 255 255 255').waitFor()
  const light = await main.getAttribute('src')
  assert.match(light!, /^blob:/)
  assert.equal(await secondary.getAttribute('src'), light)
  assert.deepEqual(await counts(), [2, 2])
  assert.deepEqual(await pixels(), [0, 0, 0, 0, 255])
  if (touch) await button('深色').tap()
  else await button('深色').click()
  await page.waitForFunction((old) => document.querySelector('img')?.src !== old, light)
  assert.deepEqual(await pixels(), [0, 245, 247, 246, 255])
  assert.equal(await secondary.getAttribute('src'), await main.getAttribute('src'))
  await button('移除副图').click()
  await secondary.waitFor({ state: 'detached' })
  assert.deepEqual(await counts(), [2, 2])
  await button('卸载').click()
  assert.deepEqual(await counts(), [0, 2])
  await button('挂载').click()
  await main.waitFor()
  assert.deepEqual(await counts(), [2, 2])
  await button('损坏图片').click()
  const alert = page.getByRole('alert')
  await alert.waitFor()
  assert.match(await alert.innerText(), /无法解码/)
  assert.deepEqual(await counts(), [0, 2])
  await button('重试').click()
  await alert.waitFor()
  await page.getByText('error', { exact: true }).waitFor()

  const png = readFileSync('site/assets/image-view.png')
  let authorized = false
  const paths: string[] = []
  const server = createServer((request, response) => {
    paths.push(request.url!)
    if (authorized) response.setHeader('Access-Control-Allow-Origin', '*')
    response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' })
    if (request.url !== '/slow.png') response.end(png)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const bound = server.address()
    assert(bound && typeof bound !== 'string')
    const url = 'http://127.0.0.1:' + bound.port + '/paper.png'
    await page.getByLabel('图源').fill(url)
    await button('加载').click()

    await page.getByText(/请检查地址和跨域授权/).waitFor()
    assert.deepEqual(await counts(), [0, 2])
    authorized = true
    await button('重试').click()
    await page.getByText(/^image\/png 640 480/).waitFor()
    assert.deepEqual(paths, ['/paper.png', '/paper.png'])
    assert.deepEqual(await counts(), [2, 4])
    await button('卸载').click()
    assert.deepEqual(await counts(), [0, 4])
    const slow = new URL('/slow.png', url).href
    await page.getByLabel('图源').fill(slow)
    const [[, response]] = await Promise.all([
      once(server, 'request', { signal: AbortSignal.timeout(6500) }),
      button('加载').click(),
    ])

    await page.getByText('loading', { exact: true }).waitFor()
    await button('挂载').click()
    await main.waitFor()
    response.end(png)
    assert.deepEqual(await pixels(), [0, 245, 247, 246, 255])
    assert.deepEqual(await counts(), [2, 4])

    if (!touch) {
      // The two existing entries plus 30 independent sources fill the cache.
      const show = async (index: number) => {
        const variant =
          'data:image/svg+xml,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="' + (index + 2) + '" height="2"/>',
          )
        await page.getByLabel('图源').fill(variant)
        await button('加载').dispatchEvent('click')
        await page.locator('img[width="' + (index + 2) + '"]').waitFor()
      }
      for (let i = 0; i < 30; i++) await show(i)
      assert.deepEqual(await counts(), [2, 64])
      await show(0)
      assert.deepEqual(await counts(), [2, 64])
      await show(30)
      await show(31)
      await show(32)
      await show(0)
      // The refreshed first variant survived, the second was evicted.
      assert.deepEqual(await counts(), [2, 70])
      await show(1)
      assert.deepEqual(await counts(), [2, 72])
    }
    assert.deepEqual(paths, ['/paper.png', '/paper.png', '/slow.png'])
    await button('卸载').click()
    assert.equal((await counts())[0], 0)
    return [url, url, slow]
  } finally {
    server.close()
    server.closeAllConnections()
  }
}
