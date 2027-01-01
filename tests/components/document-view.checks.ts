import assert from 'node:assert/strict'
import type { Page } from 'playwright'
export async function checkDocumentView(page: Page, touch: boolean) {
  const change = page.getByRole('button', { name: '切换内容' })
  await change.waitFor()
  for (let i = 1; i <= 6; i++) await page.getByRole('heading', { level: i, name: '分节 ' + i }).waitFor()
  assert.equal(await page.locator('strong').innerText(), '<img src=x>')
  assert.equal(await page.locator('img,[contenteditable]').count(), 0)
  assert.equal(await page.locator('br').count(), 1)
  assert.equal(await page.locator('ol').getAttribute('start'), '9')
  assert.equal(await page.locator('ul li').count(), 1)
  assert.equal(
    await page.locator('blockquote p').evaluate((el) => getComputedStyle(el).color),
    touch ? 'rgb(163, 163, 163)' : 'rgb(71, 71, 71)',
  )
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    page.viewportSize()!.width,
  )
  await page.locator('h2').dblclick()
  assert.equal(await page.locator('output').innerText(), '已处理')
  if (touch) await change.tap()
  else await change.click()
  const alert = page.getByRole('alert')
  await alert.waitFor()
  assert.match(await alert.innerText(), /root.content.0.attrs.level/)
  await page.locator('output').filter({ hasText: 'wdf.invalid_heading_level' }).waitFor()
  await change.click()
  await page.locator('h6').waitFor()
  assert.equal(await alert.count(), 0)
}
