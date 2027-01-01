import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkHeatmap(page: Page, touch: boolean) {
  const grid = page.getByRole('group', { name: '活动' })
  const cells = grid.getByRole('button')
  const today = grid.locator('[aria-current=date]')
  const tip = grid.getByRole('tooltip')
  await today.waitFor()
  const key = await today.getAttribute('data-date')
  assert.equal(await cells.count(), 91)
  assert.equal(await today.getAttribute('aria-label'), key + '，6 条记录')
  assert.equal(await today.getAttribute('data-level'), '4')
  const empty = cells.nth(28)
  if (!touch) {
    await today.hover()
    await tip.waitFor()
    assert.equal(await tip.innerText(), key + '，6 条记录')
    assert.deepEqual(
      await tip.evaluate((el) => {
        const style = getComputedStyle(el)
        return [style.borderRadius, style.transitionDuration.split(',')[0], style.boxShadow]
      }),
      ['16px', '0.12s', 'rgba(0, 0, 0, 0.25) 0px 12px 40px 0px'],
    )
    await page.keyboard.press('Escape')
    await tip.waitFor({ state: 'hidden' })
    await empty.hover()
    await tip.waitFor()
    assert.equal(await tip.innerText(), await empty.getAttribute('data-date'))
    await page.mouse.move(0, 0)
    await tip.waitFor({ state: 'hidden' })
    await cells.first().focus()
    await page.keyboard.press('Tab')
    await cells.nth(1).and(page.locator(':focus-visible')).waitFor()
    await tip.waitFor()
    assert.equal(await tip.innerText(), await cells.nth(1).getAttribute('data-date'))
    await today.press('Enter')
  } else {
    await today.tap()
    assert.equal(await tip.isVisible(), false)
  }
  const out = page.locator('output')
  await out.waitFor()
  assert.deepEqual(JSON.parse(await out.innerText()), {
    date: key,
    count: 6,
    level: 4,
    isToday: true,
    isActive: false,
  })
  assert.equal(await today.getAttribute('aria-pressed'), 'false')
  await page.getByRole('button', { name: '应用' }).click()
  assert.equal(await today.getAttribute('aria-pressed'), 'true')
  const ring = await today.evaluate((el) => getComputedStyle(el).boxShadow)
  assert.match(ring, /inset/)
  assert.match(ring, /1.5px/)
  await empty.click()
  assert.equal(JSON.parse(await out.innerText()).count, 0)
  await page.getByRole('button', { name: '应用' }).click()
  assert.equal(await empty.getAttribute('aria-pressed'), 'true')
  assert.equal(await today.getAttribute('aria-pressed'), 'false')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await empty.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
}
