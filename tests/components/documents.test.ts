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
  test('读写卡片 · 首帧延迟时先完成定位再进入编辑 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 320, height: 780 }, hasTouch: true })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/document-card/')
    await page.evaluate(() => {
      document.addEventListener('transitionend', (event) => {
        if (
          event.propertyName === 'top' &&
          event.target instanceof HTMLElement &&
          event.target.matches('[data-phase=opening]')
        ) {
          performance.mark('positioned')
        }
      })
      const frame = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (callback) =>
        frame((time) => {
          if (!document.querySelector('[data-phase=opening],[data-phase=prepare]')) return callback(time)
          // Simulate a busy renderer missing the entire 320ms transition window.
          performance.mark('delayed-opening')
          window.setTimeout(() => callback(performance.now()), 450)
        })
    })
    await page.addStyleTag({ content: '[data-phase=opening] { transition-duration: 530ms !important }' })
    await page.getByRole('button', { name: '切换到编辑模式' }).tap()
    const dialog = page.locator('[role=dialog][data-phase=edit]')
    await dialog.waitFor()
    assert(await page.evaluate(() => performance.getEntriesByName('delayed-opening').length > 0))
    assert(await page.evaluate(() => performance.getEntriesByName('positioned').length > 0))
    assert.deepEqual(
      await dialog.evaluate((el) => {
        const { top, left, width } = el.getBoundingClientRect()
        return [top, left, width]
      }),
      [12, 12, 296],
    )
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '切换到编辑模式' }).and(page.locator(':focus')).waitFor()
  })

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

for (const engine of [chromium, webkit]) {
  test('新建 · 进退动画、空白取消、保存落位和下一份空草稿 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 960, height: 810 } })
    page.setDefaultTimeout(8000)
    await page.goto((await serve(t, process.cwd())) + '/components/composer/')
    const btn = (name: string) => page.getByRole('button', { name, exact: true })
    const field = page.getByRole('textbox', { name: '文档正文' })
    const add = btn('新建笔记')
    const shell = page.locator('[data-client-id]').first()
    const edit = page.locator('[data-phase=edit]')
    await add.click()
    await edit.waitFor()
    assert.equal(await shell.evaluate((el) => getComputedStyle(el).animationDuration), '0.18s')
    await shell.evaluate((el) => {
      el.addEventListener('animationstart', (event) => {
        if (event.target === el && el.getAttribute('data-state') === 'closing') {
          document.body.dataset.exitDuration = getComputedStyle(el).animationDuration
          document.body.dataset.exitName = (event as AnimationEvent).animationName
        }
      })
    })
    await btn('取消编辑').click()
    await page.waitForFunction(() => document.body.dataset.exitDuration != null)
    assert.equal(await page.evaluate(() => document.body.dataset.exitDuration), '0.18s')
    assert.match((await page.evaluate(() => document.body.dataset.exitName))!, /composer-exit/)
    await shell.waitFor({ state: 'detached' })
    await add.and(page.locator(':focus')).waitFor()
    await add.click()
    await edit.waitFor()
    await field.fill('昨日书摘')
    await btn('保存编辑').click()
    await btn('切换到编辑模式').waitFor()
    await page.getByText('昨日书摘').waitFor()
    await page.setViewportSize({ width: 320, height: 750 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await add.click()
    await page.getByRole('dialog', { name: '新建笔记' }).waitFor()
    await edit.waitFor()
    assert.equal(await shell.evaluate((el) => getComputedStyle(el).animationName), 'none')
    assert.equal((await field.innerText()).trim(), '')
    await btn('取消编辑').click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await page.locator('[data-client-id="3"]').waitFor({ state: 'detached' })
    await page.getByText('昨日书摘').waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  })
}
