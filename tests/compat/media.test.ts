import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, firefox, webkit, type Locator } from 'playwright'
import { serve } from '../browser.ts'
import { visit } from './pages.ts'

for (const engine of [chromium, firefox, webkit]) {
  test(engine.name() + ' · 触摸与减少动态效果', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      hasTouch: true,
      reducedMotion: 'reduce',
      colorScheme: 'dark',
      viewport: { width: 390, height: 840 },
    })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const still = async (element: Locator) => {
      assert.equal(await element.evaluate((el) => getComputedStyle(el).animationName), 'none')
      assert.equal(await element.evaluate((el) => el.getAnimations().length), 0)
    }
    page.setDefaultTimeout(10000)
    await visit(page, origin, 'switch')
    assert(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches))
    const toggle = page.getByRole('switch', { name: '启用', exact: true })
    await toggle.tap()
    assert.equal(await toggle.isChecked(), false)
    assert.deepEqual(
      await toggle.evaluate((el) => {
        const track = el.nextElementSibling!
        return [track, track.firstElementChild!].map((e) => getComputedStyle(e).transitionDuration)
      }),
      ['0s', '0s'],
    )
    await visit(page, origin, 'menu')
    await button('更多操作').tap()
    await still(page.getByRole('menu'))
    await page.getByRole('menuitem', { name: '更多', exact: true }).tap()
    await still(page.getByRole('menu').filter({ hasText: '归档' }))
    await page.getByRole('menuitem', { name: '归档' }).tap()
    await page.getByRole('menu').first().waitFor({ state: 'detached' })
    await visit(page, origin, 'dialog')
    await button('打开内部对话框').tap()
    await still(page.getByRole('dialog', { name: '内部操作' }))
    await button('关闭对话框').tap()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await button('打开侧边栏').tap()
    const drawer = page.getByRole('dialog', { name: '文档侧边栏' })
    await still(drawer)
    await button('关闭侧边栏').tap()
    await drawer.waitFor({ state: 'hidden' })
  })
}

test('Chromium · 强制颜色下的状态、原生滑块、选中标签和菜单焦点', async (t) => {
  const origin = await serve(t, process.cwd())
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ forcedColors: 'active', reducedMotion: 'reduce' })
  page.setDefaultTimeout(10000)
  await visit(page, origin, 'switch')
  assert(await page.evaluate(() => matchMedia('(forced-colors: active)').matches))
  const toggle = page.getByRole('switch', { name: '启用', exact: true })
  const colors = () =>
    toggle.evaluate((el) => {
      const track = el.nextElementSibling!
      return [track, track.firstElementChild!].map((e) => getComputedStyle(e).backgroundColor)
    })
  const on = await colors()
  await toggle.press('Space')
  const off = await colors()
  assert.notEqual(on[0], off[0])
  assert.notEqual(on[0], on[1])
  assert.notEqual(off[0], off[1])
  await visit(page, origin, 'slider')
  const range = page.getByRole('slider', { name: '数值' })
  assert.equal(await range.evaluate((el) => getComputedStyle(el).opacity), '1')
  await range.press('End')
  assert.equal(await range.inputValue(), '100')
  await visit(page, origin, 'tree')
  const group = page.getByRole('group', { name: '作品分类' })
  await group.getByRole('button', { name: /小说/ }).press('Enter')
  const outline = (el: Locator) => el.evaluate((node) => getComputedStyle(node).outlineWidth)
  assert.equal(await outline(group.locator('[data-selected]')), '2px')
  await visit(page, origin, 'menu')
  await page.getByRole('button', { name: '更多操作' }).press('Enter')
  const first = page.getByRole('menuitem', { name: '编辑', exact: true }).and(page.locator(':focus'))
  assert.equal(await outline(first), '2px')
  assert.equal(
    await page.getByRole('menu').evaluate((el) => getComputedStyle(el).backdropFilter),
    'none',
  )
})
