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

for (const engine of [chromium, webkit]) {
  test('顶栏通知 · 短驻消息、加载重启与完成退场 · ' + engine.name(), async (t) => {
    const page = await preview(t, engine, 'notice')
    const message = page.getByRole('status')
    const short = page.getByRole('button', { name: '触发一条居中通知' })
    const progress = page.getByRole('button', { name: '触发一条常驻加载通知' })
    await short.waitFor()
    const start = new Date('2026-01-01T00:00:00Z')
    await page.clock.install({ time: start })
    await page.clock.pauseAt(new Date(+start + 2000))
    await short.dispatchEvent('click')
    assert.equal(await message.textContent(), '已保存全部更改')
    assert.deepEqual(
      await message.evaluate((el) => {
        const s = getComputedStyle(el)
        return [
          s.fontSize,
          s.padding,
          s.gap,
          s.backdropFilter,
          s.transitionProperty,
          s.transitionDuration,
          s.transitionTimingFunction,
        ]
      }),
      [
        '13px',
        '6px 12px',
        '6px',
        'blur(14px)',
        'opacity, transform',
        '0.18s, 0.26s',
        'ease, cubic-bezier(0.34, 1.56, 0.64, 1)',
      ],
    )
    const width = await message.evaluate((el) => (el as HTMLElement).offsetWidth)
    await page.setViewportSize({ width: 320, height: 785 })
    const compact = await message.evaluate((el) => {
      const box = el.getBoundingClientRect()
      return {
        width: (el as HTMLElement).offsetWidth,
        center: box.left + box.width / 2,
        icon: el.querySelector('svg')!.getBoundingClientRect().width,
      }
    })
    assert.equal(compact.width, width)
    assert(Math.abs(compact.center - 160) < 1)
    assert(compact.icon > 0)
    await page.clock.runFor(2390)
    assert.equal(await message.getAttribute('data-visible'), 'true')
    await page.clock.runFor(20)
    assert.equal(await message.getAttribute('data-visible'), 'false')
    assert.equal(await message.textContent(), '已保存全部更改')
    await short.dispatchEvent('click')
    assert.equal(await message.textContent(), '已复制到剪贴板')
    await progress.dispatchEvent('click')
    const ring = message.locator('svg')
    const arc = ring.locator('circle').last()
    await page.clock.runFor(1600)
    assert.equal(await arc.getAttribute('stroke-dashoffset'), '18.85')
    assert.equal(await arc.evaluate((e) => getComputedStyle(e).transitionDuration), '0.09s')
    await progress.dispatchEvent('click')
    assert.equal(await arc.getAttribute('stroke-dashoffset'), '37.7')
    await page.clock.runFor(2800)
    assert.equal(await message.textContent(), '加载中')
    await page.clock.runFor(410)
    assert.equal(await message.textContent(), '已完成')
    assert.equal(await ring.getAttribute('data-done'), 'true')
    assert.deepEqual(
      await ring.evaluate((el) =>
        [el, el.querySelector('path')!].map((n) => getComputedStyle(n).animationDuration),
      ),
      ['0.3s', '0.3s'],
    )
    await page.clock.runFor(2980)
    assert.equal(await message.getAttribute('data-visible'), 'true')
    await page.clock.runFor(20)
    assert.equal(await message.getAttribute('data-visible'), 'false')
    assert.equal(await ring.getAttribute('data-done'), 'true')
    await page.clock.runFor(270)
    assert.equal(await message.textContent(), '')
  })
}
