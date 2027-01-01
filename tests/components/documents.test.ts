import { getSchema } from '@tiptap/core'
import { fromTiptap, toTiptap, paragraph, listItem, WdfText, type WdfDocument } from 'weimo-wdf'
import { createRichEditorExtensions } from '../../registry/weimo/_internal/document-extensions.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'
for (const engine of [chromium, webkit]) {
  test('文档阅读 · 原版字号、间距、明暗和窄屏 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 320, height: 820 }, colorScheme: 'light' })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/document-view/')
    const root = page.locator('[aria-label="文档阅读示例"]')
    await root.waitFor()
    const css = await root.evaluate((el) => {
      const style = (q: string) => getComputedStyle(el.querySelector(q)!)
      return [
        style('h1').fontSize,
        style('h1').lineHeight,
        style('strong').fontWeight,
        style('p').marginTop,
        style('blockquote').paddingLeft,
        style('li+li').marginTop,
        document.documentElement.scrollWidth,
      ]
    })
    assert.deepEqual(css, ['16px', '25.6px', '650', '16px', '20px', '4px', 320])
    await page.emulateMedia({ colorScheme: 'dark' })
    assert.equal(await root.evaluate((el) => getComputedStyle(el).color), 'rgb(250, 250, 250)')
  })
}

for (const engine of [chromium, webkit]) {
  test('读写卡片 · 640px 断点、编辑期间跨宽、工具栏收起与焦点 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 641, height: 780 } })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/document-card/')
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const open = btn('切换到编辑模式')
    await open.click()
    const inline = page.locator('[data-edit-style=inline][data-phase=edit][data-toolbar-open=true]')
    await inline.waitFor()
    const field = page.getByRole('textbox', { name: '文档正文' })
    const toolbar = inline.locator('footer')
    await page.waitForFunction(
      () => document.querySelector('[data-phase=edit] footer')?.getBoundingClientRect().height === 48,
    )
    assert.match(await toolbar.evaluate((el) => getComputedStyle(el).transitionDuration), /^0.2s/)
    await field.fill('保留这段文字')
    await page.setViewportSize({ width: 640, height: 780 })
    await inline.waitFor()
    await btn('保存编辑').click()
    await page.locator('[data-phase=closing]').waitFor()
    await open.waitFor()
    await page.getByText('保留这段文字').waitFor()
    await open.click()
    const dialog = page.getByRole('dialog', { name: '阅读札记' })
    await dialog.locator('footer').waitFor()
    await page.locator('[data-phase=edit]').waitFor()
    assert.equal(await dialog.evaluate((el) => el.getBoundingClientRect().width), 616)
    assert.equal(
      await dialog
        .locator('footer')
        .evaluate((el) => getComputedStyle(el).transitionDuration.split(',')[0]),
      '0.32s',
    )
    await field.fill('撤销这次编辑')
    await page.keyboard.press('Escape')
    await open.and(page.locator(':focus')).waitFor()
    await page.getByText('保留这段文字').waitFor()
    assert.equal(await page.evaluate(() => document.body.style.overflow), '')
  })
}

test('WDF 通过实际编辑 schema 无损往返，禁止不支持的格式', () => {
  const schema = getSchema(createRichEditorExtensions(''))
  const runs = [WdfText.plain('一行\n下一行'), WdfText.bold('重点')]
  const source: WdfDocument = {
    schema: 'weimo.document',
    version: 1,
    root: {
      type: 'doc',
      content: [
        paragraph([]),
        ...[1, 2, 3, 4, 5, 6].map((level) => ({
          type: 'heading' as const,
          attrs: { level },
          content: runs,
        })),
        { type: 'blockquote', content: [paragraph(runs), paragraph([])] },
        { type: 'bullet_list', content: [listItem(runs)] },
        { type: 'ordered_list', attrs: { start: 37 }, content: [listItem(runs), listItem([])] },
      ],
    },
  }
  const doc = schema.nodeFromJSON(toTiptap(source))
  doc.check()
  assert.deepEqual(fromTiptap(doc.toJSON()), { ok: true, value: source })
  assert.deepEqual(Object.keys(schema.marks), ['bold'])
  assert.equal(schema.nodes.codeBlock, undefined)
  assert.equal(schema.nodes.listItem!.spec.content, 'paragraph')
})
