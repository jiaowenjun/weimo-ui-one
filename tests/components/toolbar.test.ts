import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'

for (const engine of [chromium, webkit]) {
  test('浮动工具栏 · Core 三栏布局、磨砂过渡与键盘操作 · ' + engine.name(), async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ colorScheme: 'light', viewport: { width: 1100, height: 850 } })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin + '/components/toolbar/')
    const bar = page.getByRole('toolbar', { name: '浮动工具栏预览' })
    const caption = bar.getByRole('status')
    const search = bar.getByRole('button', { name: '搜索' })
    const group = bar.getByRole('group')
    const confirm = group.getByRole('button', { name: '确认' })
    const close = group.getByRole('button', { name: '关闭' })
    const box = await bar.boundingBox()
    assert(box)
    assert.deepEqual([box.width, box.height], [592, 28])
    assert.deepEqual(
      await bar.evaluate((el) =>
        Array.from(el.firstElementChild!.children, (n) => n.getBoundingClientRect().width),
      ),
      [288, 0, 288],
    )
    const geometry = await Promise.all(
      [caption, search, group, confirm, close].map(async (node) => {
        const rect = await node.boundingBox()
        assert(rect)
        return [
          rect.x - box.x,
          rect.width,
          rect.height,
          await node.evaluate((el) => getComputedStyle(el).backdropFilter),
        ]
      }),
    )
    // The title's glyph widths vary with CJK fonts and the system.
    assert.deepEqual(geometry[0]!.slice(2), [27, 'blur(14px)'])
    assert.deepEqual(geometry.slice(1), [
      [502, 28, 28, 'blur(14px)'],
      [536, 56, 28, 'blur(14px)'],
      [536, 28, 28, 'none'],
      [564, 28, 28, 'none'],
    ])
    const icon = await search.locator('svg').boundingBox()
    assert.equal(icon?.width, 16)
    // Keep the hover tint behind the icon, clipped inside the round button.
    for (const control of [search, confirm, close]) {
      assert.deepEqual(
        await control.evaluate((el) => {
          const style = getComputedStyle(el)
          return [style.isolation, style.overflow, getComputedStyle(el, '::after').zIndex]
        }),
        ['isolate', 'hidden', '-1'],
      )
    }
    const motion = () =>
      search.evaluate((el) => {
        const css = getComputedStyle(el)
        return [
          css.transitionDuration.split(', ')[0],
          css.transitionTimingFunction.split(', ')[0],
          getComputedStyle(el, '::after').transitionDuration,
        ]
      })
    assert.deepEqual(await motion(), ['0.15s', 'ease', '0.18s'])
    // WebKit can cancel a running transition when a theme or hover changes.
    // Wait for the replacement transition as well, then inspect the final style.
    const settle = () =>
      page.waitForFunction(() =>
        document
          .querySelector('[role="toolbar"]')!
          .getAnimations({ subtree: true })
          .every((a) => a.playState === 'finished'),
      )
    await search.hover()
    await settle()
    assert.equal(await search.evaluate((el) => getComputedStyle(el, '::after').opacity), '0.12')
    await page.mouse.down()
    await settle()
    assert(
      Math.abs((await search.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)) - 1.05) <
        0.001,
    )
    await page.mouse.up()
    assert.equal(await caption.innerText(), '搜索中')
    await search.press('ArrowRight')
    assert(await confirm.evaluate((el) => el === document.activeElement))
    await page.keyboard.press('Enter')
    assert.equal(await caption.innerText(), '已确认')
    await page.keyboard.press('End')
    await page.keyboard.press('Space')
    assert.equal(await caption.innerText(), '浮动栏')
    await page.mouse.move(0, 0)
    const slider = page.getByRole('slider', { name: '浮动工具栏背景灰度' })
    for (const [level, tone, color] of [
      ['12', 'dark', 'rgba(255, 255, 255, 0.9)'],
      ['100', 'light', 'rgba(15, 23, 42, 0.9)'],
    ] as const) {
      await slider.fill(level)
      if (level === '12')
        assert.match(
          await bar.locator('..').evaluate((el) => el.getAttribute('style') ?? ''),
          /rgb\(31, 31, 31\)/,
        )
      await bar.locator('[data-wm-button-group][data-wm-tone="' + tone + '"]').waitFor()
      await settle()
      for (const node of [caption, search, group]) {
        assert.equal(await node.evaluate((el) => getComputedStyle(el).color), color)
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await caption.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
    assert.deepEqual(await motion(), ['0s', 'ease', '0s'])
    await page.setViewportSize({ width: 320, height: 720 })
    await close.click()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(errors, [])
  })
}
