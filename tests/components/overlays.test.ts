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

for (const engine of [chromium, webkit]) {
  test('操作对话框 · 复核 Core 网格、窄屏贴底、磨砂与进退动画 · ' + engine.name(), async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1100, height: 850 }, colorScheme: 'light' })
    page.setDefaultTimeout(6500)
    await page.goto(origin + '/components/dialog/')
    await page.evaluate(() => {
      document.addEventListener('animationstart', (event) => {
        const target = event.target
        if (!(target instanceof HTMLElement) || target.role !== 'dialog') return
        const style = getComputedStyle(target)
        const effect = target.getAnimations()[0]?.effect
        if (!(effect instanceof KeyframeEffect)) return
        const frame = effect.getKeyframes().find((k) => Number(k.opacity) === 0)
        const matrix = new DOMMatrix(String(frame?.transform))
        document.body.dataset[target.dataset.state!] = JSON.stringify([
          style.animationDuration,
          style.animationTimingFunction,
          Math.round(matrix.a * 100),
          matrix.f,
        ])
      })
    })
    const trigger = page.getByRole('button', { name: '打开内部对话框' })
    const root = page.getByRole('dialog', { name: '内部操作' })
    const save = root.getByRole('button', { name: '保存' })
    const close = root.getByRole('button', { name: '关闭对话框' })
    await trigger.click()
    await root.waitFor()
    await page.waitForFunction(
      () =>
        document.body.dataset.open && !document.querySelector('[role=dialog]')?.getAnimations().length,
    )
    const animation = JSON.stringify(['0.16s', 'ease-out', 98, 10])
    assert.equal(await page.locator('body').getAttribute('data-open'), animation)
    assert(await close.evaluate((el) => el === document.activeElement))
    assert.deepEqual(await root.boundingBox(), { x: 270, y: 334.25, width: 560, height: 181.5 })
    assert.deepEqual(
      await root.evaluate((el) => {
        const mask = getComputedStyle(el.parentElement!.previousElementSibling!)
        const h = el.querySelector('h2')!
        const p = el.querySelector('p')!
        return [
          getComputedStyle(el).borderRadius,
          mask.backdropFilter,
          mask.animationDuration,
          getComputedStyle(h).fontWeight,
          getComputedStyle(h).fontSize,
          getComputedStyle(h).backgroundColor,
          getComputedStyle(p).backgroundColor,
          getComputedStyle(p.parentElement!).padding,
          ...Array.from(el.querySelectorAll('button')).flatMap((b) => [
            b.offsetWidth,
            getComputedStyle(b).backdropFilter,
            b.querySelector('svg')!.getBoundingClientRect().width,
            getComputedStyle(b, '::after').transitionDuration,
          ]),
        ]
      }),
      [
        '16px',
        'blur(4px)',
        '0.16s',
        '620',
        '18px',
        'rgb(255, 255, 255)',
        'rgb(255, 255, 255)',
        '72px 20px 88px',
        44,
        'blur(14px)',
        16,
        '0.18s',
        44,
        'blur(14px)',
        20,
        '0.18s',
      ],
    )
    await page.emulateMedia({ colorScheme: 'dark' })
    assert.equal(
      await root.locator('p').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(31, 31, 31)',
    )
    await page.setViewportSize({ width: 375, height: 720 })
    assert.deepEqual(await root.boundingBox(), { x: 12, y: 507, width: 351, height: 201 })
    await save.click()
    await root.waitFor({ state: 'detached' })
    assert.equal(await page.locator('body').getAttribute('data-closed'), animation)
    await page.waitForFunction(() => document.activeElement?.textContent === '打开内部对话框')
    assert.equal(
      await page.getByRole('region', { name: '操作对话框' }).locator('output').innerText(),
      '已保存',
    )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await trigger.click()
    assert.equal(await root.evaluate((el) => getComputedStyle(el).animationName), 'none')
    await close.click()
    await root.waitFor({ state: 'detached' })
  })
}
