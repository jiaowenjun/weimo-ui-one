import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'
for (const engine of [chromium, webkit]) {
  test('文档阅读 · 原版字号、间距、明暗和窄屏 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 320, height: 820 }, colorScheme: 'light' })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/document-view/')
    const root = page.locator('[aria-label="文档阅读示例"]')
    await root.waitFor()
    const css = await root.evaluate((el) => {
      const style = (q: string) => getComputedStyle(el.querySelector(q)!)
      return [
        style('h1').fontSize,
        style('h1').lineHeight,
        style('strong').fontWeight,
        style('p').marginTop,
        style('blockquote').paddingLeft,
        style('li+li').marginTop,
        document.documentElement.scrollWidth,
      ]
    })
    assert.deepEqual(css, ['16px', '25.6px', '650', '16px', '20px', '4px', 320])
    await page.emulateMedia({ colorScheme: 'dark' })
    assert.equal(await root.evaluate((el) => getComputedStyle(el).color), 'rgb(250, 250, 250)')
  })
}
