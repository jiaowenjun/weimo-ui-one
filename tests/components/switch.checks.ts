import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkSwitch(page: Page, touch: boolean) {
  const toggle = page.getByRole('switch', { name: '启用', exact: true })
  const disabled = page.getByRole('switch', { name: '禁用项' })
  const events = () => page.locator('output').textContent()
  const data = () =>
    page.locator('form').evaluate((el) => Object.fromEntries(new FormData(el as HTMLFormElement)))
  const track = toggle.locator('+ span')
  const thumb = track.locator('span')
  assert.deepEqual(await data(), { enabled: 'yes' })
  const layout = await toggle.evaluate((el) => {
    const root = el.parentElement!.parentElement!
    const text = getComputedStyle(root.firstElementChild!)
    return [
      getComputedStyle(root).gap,
      text.fontSize,
      root.firstElementChild!.getBoundingClientRect().height,
    ]
  })
  assert.deepEqual(layout, ['6px', '12px', 14.390625])
  const size = await toggle.boundingBox()
  assert(size)
  assert.deepEqual([size.width, size.height], touch ? [44, 44] : [34, 18])
  const rect = await track.boundingBox()
  assert(rect)
  assert.deepEqual([rect.width, rect.height], [34, 18])
  const knob = await thumb.boundingBox()
  assert(knob)
  assert.deepEqual([knob.width, knob.height, knob.x - rect.x, knob.y - rect.y], [14, 14, 18, 2])
  assert(await disabled.isDisabled())
  const box = await disabled.boundingBox()
  assert(box)
  await page.mouse.click(box.x + 10, box.y + 10)
  await page.getByText('已启用', { exact: true }).click()
  assert.equal(await events(), '[]')
  if (touch) {
    await page.touchscreen.tap(size.x + 2, size.y + 2)
    assert.equal(await toggle.isChecked(), false)
    assert.deepEqual(await data(), {})
    await toggle.tap()
    assert.deepEqual(await data(), { enabled: 'yes' })
    assert.equal(await events(), '[false,true]')
    return
  }
  const scope = page.locator('[data-wm-mode]')
  for (const brand of ['orange', 'blue', 'orange-blue']) {
    await scope.evaluate((el, value) => el.setAttribute('data-wm-brand', value), brand)
    for (const mode of ['dark', 'light']) {
      await scope.evaluate((el, value) => el.setAttribute('data-wm-mode', value), mode)
      await track.evaluate((el) =>
        Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
      )
      const palette = await track.evaluate((el) => [
        getComputedStyle(el).backgroundColor,
        getComputedStyle(el.firstElementChild!).backgroundColor,
      ])
      assert.deepEqual(
        palette,
        mode === 'light'
          ? ['color(srgb 0.2775 0.2775 0.2775)', 'rgb(246, 245, 243)']
          : ['color(srgb 0.834 0.834 0.834)', 'rgb(18, 18, 18)'],
      )
    }
  }
  const frames = await toggle.evaluate((el) => {
    const input = el as HTMLInputElement,
      track = el.nextElementSibling!,
      thumb = track.firstElementChild!
    const x = () => thumb.getBoundingClientRect().left - track.getBoundingClientRect().left
    const start = x()
    input.click()
    const animations = track.getAnimations({ subtree: true })
    for (const animation of animations) {
      animation.pause()
      animation.currentTime = 80
    }
    const mid = x()
    input.click()
    for (const animation of track.getAnimations({ subtree: true })) animation.finish()
    return { start, mid, end: x(), duration: animations.map((a) => a.effect!.getTiming().duration) }
  })
  assert.deepEqual(frames.duration, [160, 160])
  assert(frames.mid > 2 && frames.mid < 18)
  assert.deepEqual([frames.start, frames.end], [18, 18])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await toggle.press('Space')
  await page.getByText('已禁用', { exact: true }).waitFor()
  assert.equal(await track.evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
  assert.equal(await track.evaluate((el) => getComputedStyle(el).outlineWidth), '2px')
  assert.equal(await toggle.evaluate((el) => (el as HTMLInputElement).validity.valueMissing), true)
  assert.equal(await track.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(230, 230, 230)')
  assert.deepEqual(await data(), {})
  await page.getByRole('button', { name: '重置表单' }).click()
  assert.equal(await toggle.isChecked(), false)
  await toggle.press('Enter')
  await page.getByText('已启用', { exact: true }).waitFor()
  assert.deepEqual(await data(), { enabled: 'yes' })
  const held = page.getByRole('switch', { name: '拒绝回传' })
  await held.click()
  assert.equal(await held.isChecked(), false)
  assert.deepEqual(await data(), { enabled: 'yes' })
  assert.equal(await events(), '[false,true,false,true,true]')
}
