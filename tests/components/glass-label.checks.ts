import assert from 'node:assert/strict'
import type { Page } from 'playwright'
export async function checkGlassLabel(page: Page, touch: boolean) {
  const label = page.locator('#label')
  const big = page.locator('#large')
  const tone = async (value: string) => page.locator('#label[data-wm-tone="' + value + '"]').waitFor()
  await tone('light')
  assert.equal((await label.boundingBox())?.height, 27)
  assert.equal((await big.boundingBox())?.height, 32)
  const paint = (color: string) =>
    page.locator('canvas').evaluate((el: HTMLCanvasElement, c) => {
      const ctx = el.getContext('2d')!
      ctx.fillStyle = c
      ctx.fillRect(0, 0, el.width, el.height)
      window.dispatchEvent(new Event('scroll'))
    }, color)
  await paint('black')
  await tone('dark')
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('#label')!).color === 'rgba(255, 255, 255, 0.9)',
  )
  await paint('white')
  await tone('light')
  await page.locator('#media').evaluate((el) => (el.dataset.wmBackdrop = 'dark'))
  await tone('dark')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await label.evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
  const remove = page.getByRole('button', { name: '移除 X' })
  if (touch) await remove.tap()
  else await remove.click()
  await label.waitFor({ state: 'detached' })
  await paint('black')
  assert.equal(await big.getAttribute('data-wm-tone'), 'light')
}
