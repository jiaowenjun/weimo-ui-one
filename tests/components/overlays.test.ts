import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'

for (const engine of [chromium, webkit]) {
  test('操作菜单 · 复核 Core 材质、标记居中和进退动画 · ' + engine.name(), async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1100, height: 850 }, colorScheme: 'light' })
    await page.goto(origin + '/components/menu/')
    await page.evaluate(() => {
      document.addEventListener('animationstart', (event) => {
        const target = event.target
        if (!(target instanceof HTMLElement) || target.role !== 'menu') return
        const state = target.dataset.state!
        document.body.dataset[state] = getComputedStyle(target).animationDuration
      })
    })
    const trigger = page.getByRole('button', { name: '更多操作' })
    const root = page.getByRole('menu').first()
    await trigger.click()
    await page.waitForFunction(() => document.body.dataset.open)
    assert.equal(await page.locator('body').getAttribute('data-open'), '0.2s, 0.28s')
    const metrics = await root.evaluate((el) => {
      const s = getComputedStyle(el)
      const marker = el.querySelector('[role=menuitemcheckbox] svg')!
      const icon = marker.getBoundingClientRect()
      const row = marker.closest('[role=menuitemcheckbox]')!.getBoundingClientRect()
      return [
        s.width,
        s.height,
        s.borderRadius,
        s.padding,
        s.backdropFilter,
        s.transformOrigin,
        Math.abs(row.y + row.height / 2 - icon.y - icon.height / 2) < 0.1,
      ]
    })
    assert.deepEqual(metrics, ['180px', '296px', '16px', '4px 8px', 'blur(14px)', '180px -6px', true])
    await page.getByRole('menuitem', { name: '更多', exact: true }).hover()
    const sub = page.getByRole('menu').nth(1)
    await sub.waitFor()
    assert.deepEqual(
      await sub.evaluate((el) => [getComputedStyle(el).width, getComputedStyle(el).height]),
      ['180px', '86px'],
    )
    await page.keyboard.press('Escape')
    await sub.waitFor({ state: 'detached' })
    assert.equal(await page.locator('body').getAttribute('data-closed'), '0.13s')
    assert(await root.isVisible())
    await page.getByRole('menuitem', { name: '复制' }).click()
    await root.waitFor({ state: 'detached' })
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === '更多操作')
    assert.equal(
      await page.getByRole('region', { name: '操作菜单' }).locator('output').innerText(),
      '复制',
    )
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      })
      await trigger.click()
      assert.equal(await root.evaluate((el) => getComputedStyle(el).backdropFilter), 'none')
      assert.equal(
        await root.evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgb(255, 255, 255)',
      )
    }
  })
}
