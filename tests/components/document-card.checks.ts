import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkDocumentCard(page: Page, touch: boolean) {
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const enter = btn('切换到编辑模式')
  const edit = page.locator('[data-phase=edit]')
  const field = page.getByRole('textbox', { name: '文档正文' })
  const save = btn('保存编辑')
  const send = async (success: boolean) => {
    await page.evaluate(
      (ok) => document.dispatchEvent(new CustomEvent('complete-write', { detail: ok })),
      success,
    )
  }
  const open = async () => {
    if (touch) await enter.tap()
    else await enter.press('Enter')
    await edit.waitFor()
    await field.waitFor()
  }
  await open()
  assert.equal(await edit.getAttribute('data-edit-style'), touch ? 'dialog' : 'inline')
  if (touch) {
    const dialog = page.getByRole('dialog', { name: '读写测试' })
    const position = await dialog.evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        top: el.getBoundingClientRect().top,
        cssTop: style.top,
        position: style.position,
        transform: style.transform,
        inline: el.getAttribute('style'),
        viewportTop: window.visualViewport?.offsetTop,
        browser: navigator.userAgent,
      }
    })
    assert.equal(position.top, 12, JSON.stringify(position))
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden')
  }
  await field.click()
  await page.keyboard.press('End')
  await page.keyboard.insertText('改动')
  await field.getByText('原文改动').waitFor()
  await page.keyboard.press('ControlOrMeta+z')
  await field.getByText('原文', { exact: true }).waitFor()
  await page.keyboard.insertText('取消')
  await btn('取消编辑').click()
  await enter.waitFor()
  await enter.and(page.locator(':focus')).waitFor()
  await page.getByText('原文', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => document.body.style.overflow), '')
  await open()
  await field.click()
  await page.keyboard.press('End')
  await field.dispatchEvent('compositionstart', { data: 'zh' })
  await page.keyboard.press('ControlOrMeta+s')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('output').textContent(), '0 / edit')
  await field.dispatchEvent('compositionend', { data: '中' })
  await page.keyboard.insertText('中文')
  await field.getByText('原文中文').waitFor()
  await btn('切换粗体').click()
  await page.keyboard.insertText('重点')
  await field.locator('strong').filter({ hasText: '重点' }).waitFor()
  await save.click()
  await page.getByText('保存中…').waitFor()
  assert(await save.isDisabled())
  await send(false)
  await page.getByRole('alert').waitFor()
  assert.match(await field.innerText(), /原文中文重点/)
  assert.equal(await page.locator('output').textContent(), '1 / edit')
  await save.click()
  await page.getByText('保存中…').waitFor()
  await send(true)
  await enter.waitFor()
  assert.equal(await page.locator('output').textContent(), '2 / view')
  await page.locator('strong').filter({ hasText: '重点' }).waitFor()
  const saved = JSON.parse((await page.locator('pre').textContent())!)
  assert.deepEqual(saved.root.content[0].content, [
    { type: 'text', text: '原文中文' },
    { type: 'text', text: '重点', marks: [{ type: 'bold' }] },
  ])
  await open()
  await save.click()
  await page.getByText('保存中…').waitFor()
  await page.evaluate(() =>
    Array.from(document.querySelectorAll('button'))
      .find((b) => b.textContent === '卸载')!
      .click(),
  )
  await page.getByText('3 / 中止').waitFor()
  await send(true)
  await page.waitForFunction(() => !document.body.style.overflow)
  assert.deepEqual(JSON.parse((await page.locator('pre').textContent())!), saved)
}
