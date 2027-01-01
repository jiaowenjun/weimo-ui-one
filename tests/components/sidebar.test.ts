import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'

for (const engine of [chromium, webkit]) {
  test('侧边栏 · 常驻与抽屉预览、拖动回弹及方向判断 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1100, height: 780 }, colorScheme: 'light' })
    page.setDefaultTimeout(6500)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto((await serve(t, process.cwd())) + '/components/sidebar/')
    const frame = page.getByRole('complementary', { name: '侧边栏' })
    const trigger = page.getByRole('button', { name: '打开抽屉侧边栏' })
    const dialog = page.getByRole('dialog', { name: '抽屉侧边栏', exact: true })
    const close = dialog.getByRole('button', { name: '关闭抽屉侧边栏示例' })
    await trigger.waitFor()
    assert.deepEqual(await frame.boundingBox(), { x: 43, y: 16, width: 290, height: 748 })
    const preview = page.getByRole('img', { name: '空白常驻侧边栏预览' })
    const blank = await preview.boundingBox()
    assert(blank && blank.width === 188 && blank.height === 232)
    const heading = (el: Element) => {
      const style = getComputedStyle(el)
      return [style.fontSize, style.fontWeight, style.textRendering.toLowerCase()]
    }
    const typography = ['13px', '560', 'optimizelegibility']
    assert.deepEqual(await preview.locator('strong').evaluate(heading), typography)
    assert.deepEqual(await page.locator('.sidebar-trigger > span').evaluate(heading), typography)
    const shown = async (x: number) =>
      page.waitForFunction(
        (x) => document.querySelector('dialog[open]')?.getBoundingClientRect().x === x,
        x,
      )
    await trigger.press('Enter')
    await shown(15)
    assert.deepEqual(await dialog.boundingBox(), { x: 15, y: 15, width: 290, height: 750 })
    assert.deepEqual(await dialog.locator('strong').evaluate(heading), typography)
    assert.equal(await close.count(), 1)
    assert.equal(await dialog.getByRole('button').count(), 1)
    const start = async (from: number, to: number) => {
      await page.mouse.move(from, 365)
      await page.mouse.down()
      await page.mouse.move(to, 365, { steps: 3 })
    }
    // A slow drag below half the width must return instead of dismissing.
    await start(205, 155)
    const box = await dialog.boundingBox()
    assert.equal(box?.x, -35)
    await page.waitForTimeout(150)
    await page.mouse.up()
    await shown(15)
    await start(90, 180)
    await page.mouse.up()
    assert.equal((await dialog.boundingBox())?.x, 15)
    await start(252, 50)
    await page.waitForTimeout(430)
    await page.mouse.up()
    await dialog.waitFor({ state: 'hidden' })
    assert(await trigger.evaluate((el) => el === document.activeElement))
    await page.setViewportSize({ width: 320, height: 780 })
    await trigger.click()
    await shown(12)
    await close.click()
    await dialog.waitFor({ state: 'hidden' })
    await page.locator('#examples summary').click()
    const demo = page.getByRole('button', { name: '打开笔记目录' })
    await demo.press('Enter')
    const demoDialog = page.getByRole('dialog', { name: '笔记目录' })
    await demoDialog.getByRole('link', { name: '全部笔记' }).click()
    await demoDialog.waitFor({ state: 'hidden' })
    assert(await demo.evaluate((el) => el === document.activeElement))
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    assert.deepEqual(errors, [])
  })
}
