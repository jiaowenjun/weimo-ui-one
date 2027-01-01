import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkSiteShell(page: Page, touch: boolean) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const opener = button('打开侧边栏')
  const drawer = page.getByRole('dialog', { name: '侧边栏' })
  const input = page.getByLabel('草稿')
  const resize = async (width: number) => {
    await page.setViewportSize({ width, height: 780 })
    await page
      .locator('[data-sidebar-variant=' + (width < 700 ? 'drawer' : 'normal') + ']')
      .waitFor({ state: 'attached' })
  }
  const open = async () => {
    if (touch) await opener.tap()
    else await opener.press('Enter')
    await drawer.waitFor()
    await page.waitForFunction(() => document.querySelector('dialog')?.getBoundingClientRect().x === 12)
  }
  await input.fill('keep')
  await page.waitForFunction(() => document.title === 'notes - 笔记')
  if (!touch) {
    await resize(701)
    await page.getByRole('link', { name: '收藏' }).click()
    assert.equal(await page.locator('[aria-current=page]').innerText(), '收藏')
    await resize(700)
    assert.equal((await page.locator('aside').boundingBox())?.x, 30)
    assert.equal(await opener.isVisible(), false)
    await resize(699)
  }
  await open()
  await page.getByRole('link', { name: touch ? '收藏' : '我的笔记' }).click()
  await drawer.waitFor({ state: 'hidden' })
  await opener.and(page.locator(':focus')).waitFor()
  assert.equal(await page.title(), (touch ? 'favorites' : 'notes') + ' - 笔记')
  assert.equal(await input.inputValue(), 'keep')
  await button('切换侧栏').click()
  await open()
  assert.equal(await drawer.getByRole('link').count(), 0)
  await button('自定义关闭').click()
  await drawer.waitFor({ state: 'hidden' })
  await resize(320)
  await button('通知').click()
  await page.locator('[data-site-slot=actions] [data-site-yield]').waitFor()
  const timing = await opener.evaluate((el) => getComputedStyle(el).transitionDuration)
  assert.equal(timing, '0.24s')
  await button('通知').click()
  await page.locator('[data-site-yield]').first().waitFor({ state: 'detached' })
  assert.equal(await opener.evaluate((el) => getComputedStyle(el).transitionDelay), '0.32s')
  await button('切换到浅色主题').click()
  assert(await button('切换到浅色主题').isVisible())
  await button('应用 light').click()
  await button('切换到深色主题').click()
  await button('应用 dark').click()
  await button('切换到跟随系统主题').waitFor()
  assert.equal(await page.locator('[data-wm-mode]').first().getAttribute('data-wm-mode'), 'dark')
  assert.equal(await page.locator('html').getAttribute('data-wm-mode'), null)
  await open()
  await resize(700)
  await resize(699)
  assert.equal(await drawer.isVisible(), false)
  assert.equal(await input.inputValue(), 'keep')
}
