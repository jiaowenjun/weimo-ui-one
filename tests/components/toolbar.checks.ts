import assert from 'node:assert/strict'
import type { Locator, Page } from 'playwright'

export async function checkToolbar(page: Page, touch: boolean) {
  const bar = page.getByRole('toolbar', { name: '工具' })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const first = button('新建笔记'),
    middle = bar.getByRole('link'),
    last = button('完成编辑')
  const log = () => page.locator('output').textContent()
  const chromium = page.context().browser()?.browserType().name() === 'chromium'
  const focused = async (target: Locator) => {
    assert(
      await target.evaluate((el) => el === document.activeElement),
      await page.evaluate(() => document.activeElement!.outerHTML.slice(0, 150)),
    )
    assert.equal(await bar.locator('[tabindex="0"]').count(), 1)
  }
  const overflow = () =>
    bar.evaluate((el) => el.scrollWidth > el.clientWidth && el.hasAttribute('data-overflow'))
  const checkEdge = async (target: Locator) => {
    await focused(target)
    assert(
      await target.evaluate((el) => {
        const rect = el.getBoundingClientRect(),
          view = el.closest('[role="toolbar"]')!.getBoundingClientRect()
        return (
          rect.left >= view.left - 1 &&
          rect.right <= view.right + 1 &&
          document.documentElement.scrollWidth <= innerWidth
        )
      }),
    )
  }
  await first.waitFor()
  assert(await bar.getByText('隐藏操作', { exact: true }).isHidden())
  const rect = await first.boundingBox()
  assert(rect)
  assert.equal(rect.height, touch ? 44 : 28)
  if (touch) {
    assert(await overflow())
    await first.tap()
    if (chromium) {
      const cdp = await page.context().newCDPSession(page)
      const y = rect.y + rect.height / 2
      for (const [type, x] of [
        ['touchStart', 255],
        ['touchMove', 190],
        ['touchMove', 85],
        ['touchEnd', 0],
      ] as const) {
        await cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        })
      }
      await page.waitForFunction(() => document.querySelector('[role="toolbar"]')!.scrollLeft > 0)
      await cdp.detach()
    }
    await first.press('End')
    await checkEdge(last)
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await checkEdge(last)
    await last.tap()
    assert.equal(await log(), '["新建","完成"]')
    return
  }
  const view = await bar.boundingBox(),
    center = await middle.boundingBox()
  assert(view && center)
  assert(!(await overflow()))
  assert.equal(view.width, 592)
  assert(Math.abs(center.x + center.width / 2 - view.x - view.width / 2) < 1)
  await page.mouse.click(center.x - 15, rect.y + 10)
  assert.equal(await log(), '["穿透"]')
  if (chromium) {
    await button('还原').press('Tab')
    await focused(first)
  }
  await first.press('ArrowRight')
  await focused(middle)
  await middle.press('Enter')
  assert.equal(new URL(page.url()).hash, '#note')
  await middle.press('ArrowRight')
  await focused(button('移除'))
  await button('移除').press('Enter')
  await focused(button('锁定'))
  await button('锁定').press('Space')
  await focused(last)
  await last.press('ArrowRight')
  await focused(first)
  await first.press('ArrowLeft')
  await focused(last)
  await bar.evaluate((el) => el.setAttribute('dir', 'rtl'))
  await last.press('ArrowLeft')
  await focused(first)
  await first.press('ArrowRight')
  await focused(last)
  await bar.evaluate((el) => el.setAttribute('dir', 'ltr'))
  if (chromium) {
    await last.press('Tab')
    await focused(button('移除操作'))
    await page.keyboard.press('Shift+Tab')
    await focused(last)
  }
  await button('还原').press('Enter')
  await middle.press('ArrowRight')
  await focused(button('移除'))
  await button('移除操作').press('Enter')
  await focused(button('移除操作'))
  await page.locator('section').evaluate((el) => (el.style.width = '175px'))
  await page.locator('[role=toolbar][data-overflow]').waitFor()
  assert(await overflow())
  await first.press('End')
  await checkEdge(last)
  await last.press('Home')
  await checkEdge(first)
  // Reproduce a final scroll update arriving after End and before scrollend.
  await first.evaluate((el) => {
    const toolbar = el.closest<HTMLElement>('[role=toolbar]')!
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    toolbar.scrollLeft = 0
    toolbar.dispatchEvent(new Event('scrollend'))
  })
  await checkEdge(last)
  // A new user gesture must be allowed to move away from the focused control.
  await last.evaluate((el) => {
    const toolbar = el.closest<HTMLElement>('[role=toolbar]')!
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    toolbar.dispatchEvent(new Event('pointerdown'))
    toolbar.scrollLeft = 0
    toolbar.dispatchEvent(new Event('scrollend'))
  })
  assert.equal(await bar.evaluate((el) => el.scrollLeft), 0)
  await page.locator('section').evaluate((el) => (el.style.width = '592px'))
  await page.locator('[role="toolbar"][data-overflow]').waitFor({ state: 'detached' })
  assert(!(await overflow()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await first.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
}
