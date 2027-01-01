import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit, type Locator } from 'playwright'
import { serve } from '../browser.ts'
import baseline from './golden/observed.json' with { type: 'json' }

async function tone(surface: Locator, expected: string) {
  await surface.evaluate(async (el, tone) => {
    for (let i = 0; i < 45; i++) {
      if (el.getAttribute('data-wm-tone') === tone) return
      await new Promise(requestAnimationFrame)
    }
  }, expected)
  assert.equal(await surface.getAttribute('data-wm-tone'), expected)
}
async function paint(surface: Locator, color: string) {
  await surface.evaluate((el, color) => {
    const host = el.parentElement!
    host.style.background = 'white'
    const canvas = host.querySelector('canvas') ?? document.createElement('canvas')
    canvas.width = host.offsetWidth
    canvas.height = host.offsetHeight
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = color
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    host.prepend(canvas)
  }, color)
}

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' · 磨砂底图、跨域降级、分组合并采样与卸载', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport: { width: 1200, height: 1000 },
      colorScheme: 'light',
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(4500)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin + '/components/button/')
    const region = (name: string) => page.getByRole('region', { name, exact: true })
    const button = region('磨砂图标按钮').getByRole('button').first()
    const record = engine === chromium ? baseline.chromium : baseline.webkit
    await paint(button, 'black')
    await tone(button, record.slider.light.tone)
    if (engine === chromium) {
      // The macOS runner can request opaque surfaces even with a dark canvas underneath.
      const session = await page.context().newCDPSession(page)
      const transparency = (value: string) =>
        session.send('Emulation.setEmulatedMedia', {
          features: [
            { name: 'prefers-color-scheme', value: 'light' },
            { name: 'prefers-reduced-motion', value: 'reduce' },
            { name: 'prefers-reduced-transparency', value },
          ],
        })
      await transparency('reduce')
      assert.deepEqual(
        await button.evaluate((el) => {
          const style = getComputedStyle(el)
          return [style.backgroundColor, style.color, style.backdropFilter]
        }),
        ['rgb(255, 255, 255)', 'rgb(23, 23, 23)', 'none'],
      )
      await transparency('no-preference')
    }
    assert.equal(await button.evaluate((e) => getComputedStyle(e).color), 'rgba(255, 255, 255, 0.9)')
    await page.emulateMedia({ colorScheme: 'dark' })
    await tone(button, record.slider.dark.tone)
    await button.evaluate((el) => (el.parentElement!.dataset.wmBackdrop = 'light'))
    await tone(button, 'light')
    await button.evaluate((el) => {
      delete el.parentElement!.dataset.wmBackdrop
    })
    await tone(button, 'dark')
    const image = page.locator('#backdrop')
    const black = await button.evaluate((el) => {
      const canvas = el.parentElement!.querySelector('canvas')!
      const img = new Image()
      img.style.cssText = canvas.style.cssText
      img.id = 'backdrop'
      const black = canvas.toDataURL()
      canvas.getContext('2d')!.fillStyle = 'white'
      canvas.getContext('2d')!.fillRect(0, 0, canvas.width, canvas.height)
      img.src = canvas.toDataURL()
      canvas.replaceWith(img)
      return black
    })
    await tone(button, 'light')
    await image.evaluate((el, url) => ((el as HTMLImageElement).src = url), black)
    await tone(button, 'dark')
    // A second origin, with no CORS header, taints a canvas. No external request is sent.
    const cross =
      'http://127.0.0.1:' + (Number(new URL(origin).port) === 41999 ? 41998 : 41999) + '/foreign.png'
    await page.route(cross, (route) =>
      route.fulfill({ contentType: 'image/png', body: Buffer.from(black.split(',')[1]!, 'base64') }),
    )
    await image.evaluate(async (el, url) => {
      const img = el as HTMLImageElement
      img.src = url
      await img.decode()
    }, cross)
    await tone(button, 'opaque')
    const fallback = await button.evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el).backdropFilter,
    ])
    assert.match(fallback[0]!, /^rgb\(/)
    assert.equal(fallback[1], 'none')
    await image.evaluate((el, url) => ((el as HTMLImageElement).src = url), black)
    await tone(button, 'dark')
    await image.evaluate((el) => el.remove())

    const group = region('磨砂图标按钮组').getByRole('group').first()
    await paint(group, 'black')
    await tone(group, 'dark')
    const measure = () =>
      page.evaluate(async () => {
        const frame = () => new Promise(requestAnimationFrame)
        await frame()
        await frame()
        let reads = 0,
          ms = 0
        const proto = CanvasRenderingContext2D.prototype
        const original = proto.getImageData
        proto.getImageData = function (...args: Parameters<typeof original>) {
          const start = performance.now()
          const result = original.apply(this, args)
          ms += performance.now() - start
          reads++
          return result
        }
        try {
          for (let step = 0; step < 10; step++) {
            for (let i = 0; i < 8; i++) window.dispatchEvent(new Event('scroll'))
            await frame()
          }
          await frame()
          return { reads, readbackMs: ms }
        } finally {
          proto.getImageData = original
        }
      })
    const metrics = await measure()
    t.diagnostic('两组各两个按钮，10 帧共 80 次滚动通知 ' + JSON.stringify(metrics))
    assert.equal(metrics.reads, 20)
    await group.evaluate((el) => {
      const canvas = el.parentElement!.querySelector('canvas')!
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      window.dispatchEvent(new Event('scroll'))
    })
    await tone(group, 'light')
    await group.evaluate((el) => el.parentElement!.querySelector('canvas')!.remove())
    const section = region('胶囊材质切换')
    const pill = section.getByRole('button')
    await pill.scrollIntoViewIfNeeded()
    await paint(pill, 'black')
    await section.getByRole('switch').click()
    await tone(pill, 'dark')
    await section.getByRole('switch').click()
    assert.equal(await pill.getAttribute('data-wm-tone'), null)
    assert.equal((await measure()).reads, 0)
    assert.deepEqual(errors, [])
  })
}
