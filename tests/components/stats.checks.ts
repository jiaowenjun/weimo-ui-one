import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkStats(page: Page, touch: boolean) {
  const group = (name: string) => page.getByRole('group', { name, exact: true })
  const button = (name: string) => page.getByRole('button', { name })
  const missing = group('缺失')
  await missing.waitFor()
  assert.deepEqual(await missing.locator(':scope > div > span:first-child').allTextContents(), [
    '—',
    '—',
    '—',
    '—',
    '0',
    '昨天',
  ])
  assert.equal(await missing.locator('em').count(), 1)
  assert.equal(await missing.locator('small').innerText(), '明细')
  const narrow = group('长文本')
  assert(
    await narrow.evaluate(
      (el) =>
        el.scrollWidth === el.clientWidth &&
        el.children[0]!.getBoundingClientRect().bottom < el.children[1]!.getBoundingClientRect().top,
    ),
  )
  const progress = group('变化').getByText('进度', { exact: true }).locator('..').locator('span > span')
  const value = async () => Number(await progress.textContent())
  assert.equal(await progress.innerText(), '0.00')
  if (touch) {
    await button('增长').tap()
    await group('变化').getByText('100.00', { exact: true }).waitFor()
    await button('调序').tap()
    assert.equal(await value(), 100)
    return
  }
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(+start + 2000))
  await button('增长').dispatchEvent('click')
  await page.clock.runFor(400)
  assert.equal(await value(), 78.4)
  await button('调序').dispatchEvent('click')
  assert.equal(await value(), 78.4)
  await button('减少').dispatchEvent('click')
  assert.equal(await value(), 78.4)
  await page.clock.runFor(16)
  const next = await value()
  assert(next < 78.4 && next > 73)
  await page.clock.runFor(1000)
  assert.equal(await progress.innerText(), '-10.00')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await button('增长').dispatchEvent('click')
  assert.equal(await value(), 100)
}
