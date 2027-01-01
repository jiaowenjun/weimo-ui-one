import assert from 'node:assert/strict'
import type { Page } from 'playwright'
export async function checkAnimatedNumber(page: Page, touch: boolean) {
  const button = (name: string) => page.getByRole('button', { name })
  const value = page.locator('#value')
  const read = async (id = 'value') => Number(await page.locator('#' + id).textContent())
  assert.equal(await value.evaluate((e) => getComputedStyle(e).fontSize), '21px')
  if (touch) {
    await button('负数').tap()
    await page.waitForFunction(() => document.querySelector('#value')?.textContent === '-12.500')
    assert.equal(await read('instant'), -12)
    return
  }
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(+start + 2000))
  const fire = async (name: string) => {
    await button(name).dispatchEvent('click')
    await page.evaluate(() => Promise.resolve())
  }
  await fire('升到 100')
  assert.equal(await read('instant'), 100)
  assert.equal(await read('invalid'), 100)
  await page.clock.runFor(400)
  const curve = await read()
  assert(Math.abs(curve - 78.4) < 0.01, String(curve))
  assert.equal(await read('linear'), 40)
  await fire('重绘')
  await page.clock.runFor(96)
  assert.equal(await read('linear'), 49.6)
  const previous = await read()
  await fire('负数')
  assert.equal(await read(), previous)
  await page.clock.runFor(16)
  const next = await read()
  assert(next < previous && next > previous - 6, String(next))
  await page.clock.runFor(1000)
  assert.equal(await value.innerText(), '-12.500')
  await fire('中点')
  await page.clock.runFor(100)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => document.querySelector('#value')?.textContent === '50.000', null, {
    polling: 50,
    timeout: 3000,
  })
  await fire('负数')
  assert.equal(await read(), -12.5)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await fire('升到 100')
  await page.clock.runFor(32)
  await fire('挂载')
  await page.clock.runFor(1100)
  assert.equal(await value.count(), 0)
  await fire('挂载')
  assert.equal(await read(), 100)
}
