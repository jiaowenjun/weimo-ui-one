import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, firefox, webkit, type Locator } from 'playwright'
import { serve } from '../browser.ts'
import { visit } from './pages.ts'

for (const engine of [chromium, firefox, webkit]) {
  test(engine.name() + ' · 键盘、名称、状态与弹层回焦', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1120, height: 860 } })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(7500)
    const key = (key: string) => page.keyboard.press(key)
    const focus = (el: Locator) => el.and(page.locator(':focus')).waitFor()
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    await visit(page, origin, 'switch')
    const toggle = page.getByRole('switch', { name: '启用', exact: true })
    await toggle.press('Space')
    assert.equal(await toggle.isChecked(), false)
    await key('Enter')
    assert(await toggle.isChecked())

    await visit(page, origin, 'slider')
    const range = page.getByRole('slider', { name: '数值' })
    await range.press('Home')
    await key('ArrowRight')
    assert.equal(await range.inputValue(), '1')
    await key('End')
    assert.equal(await range.inputValue(), '100')

    await visit(page, origin, 'toolbar')
    const bar = page.getByRole('toolbar', { name: '浮动工具栏预览' })
    const actions = bar.getByRole('button')
    await actions.first().press('End')
    await focus(actions.last())
    await key('ArrowRight')
    await focus(actions.first())
    await key('Enter')
    await bar.getByRole('status').getByText('搜索中').waitFor()

    await visit(page, origin, 'tree')
    const group = page.getByRole('group', { name: '作品分类' })
    const novel = group.getByRole('button', { name: /小说/ })
    await novel.press('Enter')
    assert.equal(await novel.getAttribute('aria-current'), 'true')
    assert.equal(
      await group.getByRole('button', { name: '收起 图书' }).getAttribute('aria-disabled'),
      'true',
    )
    await key('Enter')
    assert.equal(await novel.getAttribute('aria-current'), null)

    await visit(page, origin, 'breadcrumb')
    const ellipsis = page
      .getByRole('navigation', { name: '标签路径', exact: true })
      .getByRole('button', { name: '展开省略的面包屑层级' })
    await ellipsis.press('Enter')
    await page.getByRole('menuitem', { name: '散文' }).waitFor()
    await key('Escape')
    await focus(ellipsis)

    await visit(page, origin, 'menu')
    const more = btn('更多操作')
    await more.press('Enter')
    const sub = page.getByRole('menuitem', { name: '更多', exact: true })
    await focus(page.getByRole('menuitem', { name: '编辑', exact: true }))
    await key('ArrowDown')
    await key('ArrowDown')
    await focus(sub)
    await key('ArrowRight')
    await focus(page.getByRole('menuitem', { name: '归档' }))
    await key('Escape')
    await focus(sub)
    await key('Escape')
    await focus(more)

    await visit(page, origin, 'dialog')
    const trigger = btn('打开内部对话框')
    await trigger.press('Enter')
    const modal = page.getByRole('dialog', { name: '内部操作' })
    await modal.waitFor()
    await focus(btn('关闭对话框'))
    await key('Shift+Tab')
    await focus(modal.getByRole('button', { name: '保存' }))
    await key('Tab')
    await focus(btn('关闭对话框'))
    await key('Escape')
    await focus(trigger)
    await page.setViewportSize({ width: 390, height: 800 })
    const open = btn('打开侧边栏')
    await open.press('Enter')
    await page.getByRole('dialog', { name: '文档侧边栏' }).waitFor()
    await key('Escape')
    await focus(open)
    assert.deepEqual(errors, [])
  })
}
