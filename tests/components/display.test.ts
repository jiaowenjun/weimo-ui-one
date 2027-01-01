import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { chromium, webkit, type BrowserType } from 'playwright'
import { serve } from '../browser.ts'

async function preview(t: TestContext, engine: BrowserType, name: string) {
  const origin = await serve(t, process.cwd())
  const browser = await engine.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1100, height: 850 }, colorScheme: 'light' })
  page.setDefaultTimeout(8000)
  await page.goto(origin + '/components/' + name + '/')
  return page
}
for (const engine of [chromium, webkit]) {
  test('内容卡片 · 分区、折叠与独立菜单 · ' + engine.name(), async (t) => {
    const page = await preview(t, engine, 'card')
    const root = page.locator('[aria-label="标题栏元信息区基础卡片预览"]')
    const toggle = root.locator('button[aria-expanded]').first()
    const before = await root.boundingBox()
    assert(before)
    assert.deepEqual(
      await root.evaluate((el) => {
        const s = getComputedStyle(el)
        const arrow = el.querySelector('button svg')!
        return [
          s.padding,
          s.gap,
          s.borderRadius,
          getComputedStyle(arrow).transitionDuration,
          getComputedStyle(el.children[1]!).transitionDuration,
          getComputedStyle(el.querySelector('button[aria-haspopup]')!).verticalAlign,
        ]
      }),
      ['13px', '16px', '16px', '0.18s', '0.2s, 0.2s, 0.2s, 0.2s', 'baseline'],
    )
    await toggle.click()
    await root.evaluate(async (el) => {
      await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished))
    })
    const after = await root.boundingBox()
    assert(after && Math.abs(after.height - before.height - 32.8) < 0.1)
    assert.equal(
      await toggle.locator('svg').evaluate((el) => getComputedStyle(el).transform),
      'matrix(0, 1, -1, 0, 0, 0)',
    )
    await root.getByRole('button', { name: '更多操作' }).click()
    await page.getByRole('menuitem', { name: '复制' }).click()
    assert.equal(await page.locator('.card-options output').innerText(), '复制')
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
    await page.getByRole('switch', { name: '切换分区边框' }).click()
    assert.equal(
      await root.locator('header').evaluate((el) => getComputedStyle(el).outlineStyle),
      'solid',
    )
  })
}

for (const engine of [chromium, webkit]) {
  test('磨砂标签 · 双尺寸、底图联动与实色回退 · ' + engine.name(), async (t) => {
    const page = await preview(t, engine, 'glass-label')
    const labels = page.locator('.label-preview > span')
    const small = labels.first()
    await small.waitFor()
    assert.deepEqual(
      await labels.evaluateAll((nodes) =>
        nodes.map((n) => {
          const s = getComputedStyle(n)
          return [s.fontSize, s.fontWeight, s.padding, s.backdropFilter, s.transitionDuration]
        }),
      ),
      [
        ['13px', '400', '6px 10px', 'blur(14px)', '0.16s, 0.16s, 0.16s'],
        ['18px', '600', '6px 10px', 'blur(14px)', '0.16s, 0.16s, 0.16s'],
      ],
    )
    await page.getByRole('slider').fill('12')
    await page.waitForFunction(
      () => document.querySelectorAll('.label-preview [data-wm-tone=dark]').length === 2,
    )
    await page.getByRole('slider').fill('100')
    await page.waitForFunction(
      () => document.querySelectorAll('.label-preview [data-wm-tone=light]').length === 2,
    )
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
      })
      assert.equal(await small.evaluate((el) => getComputedStyle(el).backdropFilter), 'none')
      assert.equal(
        await small.evaluate((el) => getComputedStyle(el).backgroundColor),
        'rgb(255, 255, 255)',
      )
    }
  })
}

for (const engine of [chromium, webkit]) {
  test('滚动数字 · 统计预览、重置与实时刷新 · ' + engine.name(), async (t) => {
    const page = await preview(t, engine, 'animated-number')
    const number = page.locator('.stat-figure')
    await number.waitFor()
    const check = async (target: number) =>
      page.waitForFunction(
        (target) => document.querySelector('.stat-figure')?.textContent === target.toLocaleString(),
        target,
      )
    await check(1024)
    assert.deepEqual(
      await number.evaluate((el) => {
        const s = getComputedStyle(el)
        return [s.fontSize, s.fontWeight, s.lineHeight, s.fontVariantNumeric]
      }),
      ['40px', '650', '44px', 'tabular-nums'],
    )
    await page.getByRole('button', { name: '+100' }).click()
    await check(1124)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: '重置数值' }).click()
    await check(1024)
    await page.evaluate(() => {
      Math.random = () => 0.95
    })
    const live = page.getByRole('switch', { name: '模拟实时刷新' })
    await live.click()
    await check(1104)
    await live.click()
    assert.equal(await live.isChecked(), false)
  })
}
