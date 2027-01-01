import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, firefox, webkit } from 'playwright'
import { serve } from '../browser.ts'
import catalog from '../../registry.json' with { type: 'json' }
import { visit, expand } from './pages.ts'

for (const engine of [chromium, firefox, webkit]) {
  test(engine.name() + ' · 全部入口窄屏与两倍缩放后可读且没有整页横向滚动', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const errors: string[] = []
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.on('pageerror', (err) => errors.push(err.message))
    for (const { name } of catalog.items) {
      await page.setViewportSize({ width: 1160, height: 900 })
      await visit(page, origin, name)
      await expand(page)
      for (const [width, zoom] of [
        [1160, 2],
        [640, 2],
        [320, 1],
      ] as const) {
        await page.setViewportSize({ width, height: 900 })
        const { excess, actual } = await page.evaluate(async (factor) => {
          const root = document.documentElement
          root.style.zoom = String(factor)
          // Allow the iframe and toolbar ResizeObservers to recompute their own widths.
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
          return { excess: root.scrollWidth - innerWidth, actual: getComputedStyle(root).zoom }
        }, zoom)
        assert.equal(Number(actual), zoom)
        if (excess > 0) errors.push([name, width, zoom, excess].join(' / '))
      }
    }
    assert.deepEqual(errors, [])
  })
}
