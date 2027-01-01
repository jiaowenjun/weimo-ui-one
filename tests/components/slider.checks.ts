import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkSlider(page: Page, touch: boolean) {
  const slider = (name: string) => page.getByRole('slider', { name, exact: true })
  const input = slider('曝光')
  const log = () => page.locator('output').textContent()
  const bounds = await input.boundingBox()
  assert(bounds)
  assert.equal(bounds.width, 140)
  assert.equal(bounds.height, touch ? 44 : 20)
  const y = bounds.y + bounds.height / 2
  const { mouse } = page
  assert.equal(await slider('末档').inputValue(), '9')
  assert.equal(await slider('只读回传').inputValue(), '0.2')
  for (const name of ['禁用', '零区间']) {
    const el = slider(name)
    assert(await el.isDisabled())
    const rect = await el.boundingBox()
    assert(rect)
    await mouse.click(rect.x + 120, rect.y + 8)
  }
  assert.equal(await log(), '[]')
  assert.equal(
    await slider('零区间').evaluate((el) =>
      el.parentElement!.style.getPropertyValue('--wm-slider-fill'),
    ),
    '0',
  )
  const form = () =>
    page.locator('form').evaluate((el) => Object.fromEntries(new FormData(el as HTMLFormElement)))
  assert.deepEqual(await form(), { exposure: '0' })

  if (touch) {
    await page.touchscreen.tap(bounds.x + 138, bounds.y + 4)
    assert.equal(await input.inputValue(), '1')
    if (page.context().browser()?.browserType().name() === 'chromium') {
      const cdp = await page.context().newCDPSession(page)
      for (const [type, x] of [
        ['touchStart', 132],
        ['touchMove', 72],
        ['touchMove', 6],
        ['touchEnd', 0],
      ] as const) {
        await cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: bounds.x + x, y }],
        })
      }
      assert.equal(await input.inputValue(), '-1')
      await cdp.detach()
    }
    return
  }
  await slider('只读回传').press('ArrowRight')
  assert.equal(await slider('只读回传').inputValue(), '0.2')
  assert.equal(await log(), '[0.3]')
  for (const key of ['ArrowLeft', 'ArrowRight', 'End', 'ArrowRight', 'Home', 'ArrowLeft'])
    await input.press(key)
  assert.equal(await log(), '[0.3,-0.25,0,1,-1]')
  assert.deepEqual(await form(), { exposure: '-1' })
  await input.evaluate((el) =>
    Promise.all(el.parentElement!.getAnimations({ subtree: true }).map((a) => a.finished)),
  )
  const motion = await page.getByRole('button', { name: '归零' }).evaluate(async (button) => {
    const root = button.previousElementSibling!
    const thumb = root.lastElementChild!
    const x = () => thumb.getBoundingClientRect().left - root.getBoundingClientRect().left
    const start = x()
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const animations = root.getAnimations({ subtree: true })
    for (const a of animations) {
      a.pause()
      a.currentTime = 150
    }
    return { start, mid: x(), timings: animations.map((a) => a.effect!.getTiming().duration) }
  })
  assert.deepEqual(motion.timings, [300, 300])
  assert(motion.start === 0 && motion.mid > 0 && motion.mid < 63)
  await mouse.move(bounds.x + 70, y)
  await mouse.down()
  await mouse.move(bounds.x + 139, y, { steps: 8 })
  assert.equal(await input.inputValue(), '1')
  const active = await input.evaluate((el) => {
    const root = el.parentElement!
    return [
      root.getAnimations({ subtree: true }).length,
      root.lastElementChild!.getBoundingClientRect().left - root.getBoundingClientRect().left,
    ]
  })
  assert.deepEqual(active, [0, 126])
  await mouse.up()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await input.press('Home')
  assert.equal(
    await input.evaluate((el) => el.parentElement!.getAnimations({ subtree: true }).length),
    0,
  )
  assert.equal(
    await input.evaluate((el) => getComputedStyle(el.parentElement!.lastElementChild!).outlineWidth),
    '2px',
  )
  if (page.context().browser()?.browserType().name() === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' })
    assert.equal(await input.evaluate((el) => getComputedStyle(el).opacity), '1')
  }
}
