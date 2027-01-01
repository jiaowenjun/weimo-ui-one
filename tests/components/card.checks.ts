import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkCard(page: Page, touch: boolean) {
  assert.equal(await page.locator('#bare > *').count(), 1)
  assert.equal(await page.locator('#only > *').count(), 2)
  assert.equal(await page.locator('#only button').innerText(), '操作')
  assert.equal(await page.locator('#static > :first-child').innerText(), '0')
  const toggle = page.locator('button[aria-expanded]').first()
  const link = page.getByRole('link', { name: '详情' })
  const region = page.locator('[id="' + (await toggle.getAttribute('aria-controls')) + '"]')
  assert.equal(await link.count(), 0)
  assert.equal((await toggle.boundingBox())?.height, touch ? 44 : 28)
  if (touch) await toggle.tap()
  else await toggle.press('Space')
  await link.waitFor()
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true')
  assert.equal(await region.evaluate((el) => el.hasAttribute('inert')), false)
  await toggle.press('Enter')
  assert.equal(await region.evaluate((el) => el.hasAttribute('inert')), true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await toggle.click()
  assert.equal(await region.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
  await page.locator('#controlled button').click()
  assert.equal(await page.locator('output').innerText(), 'true')
  assert.equal(await page.locator('#controlled button').getAttribute('aria-expanded'), 'false')
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}
