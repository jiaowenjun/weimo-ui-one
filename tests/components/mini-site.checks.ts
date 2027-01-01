import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkMiniSite(page: Page, touch: boolean) {
  const press = async (name: string) => {
    const btn = page.getByRole('button', { name, exact: true })
    if (touch) await btn.tap()
    else await btn.press('Enter')
  }
  await page.waitForFunction(() => document.title === '发布 - 主页')
  assert.equal(await page.locator('aside,dialog,[data-sidebar-variant]').count(), 0)
  await page.locator('main.mini > #contents.copy').waitFor()
  await page.getByText('状态', { exact: true }).waitFor()
  await page.getByText('导航', { exact: true }).waitFor()
  const h = page.getByRole('heading', { name: '单页站壳' })
  assert.equal(
    await h.evaluate((el) => Math.fround(parseFloat(getComputedStyle(el).fontSize))),
    Math.fround(touch ? 32 : 51.2),
  )
  await press('切换到跟随系统主题')
  await press('切换到浅色主题')
  await press('切换到深色主题')
  assert.equal(await page.locator('[data-wm-mode]').first().getAttribute('data-wm-mode'), 'dark')
  await press('标题')
  await h.waitFor({ state: 'detached' })
  await page.waitForFunction(() => document.title === '')
  assert.equal(await page.locator('#contents > button').count(), 1)
  assert.equal(await page.getByRole('button', { name: /切换到/ }).count(), 0)
  await page.evaluate(() => {
    document.title = '宿主'
  })
  await press('标题')
  await page.waitForFunction(() => document.title === '发布 - 主页')
  await press('卸载')
  await page.waitForFunction(() => document.title === '宿主')
  assert.equal(await page.locator('header').count(), 0)
}
