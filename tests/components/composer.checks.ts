import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkComposer(page: Page, touch: boolean) {
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const next = btn('下一份')
  const field = page.getByRole('textbox', { name: '文档正文' })
  const edit = page.locator('[data-phase=edit]')
  const save = btn('保存编辑')
  const settled = btn('切换到编辑模式')
  const done = () => page.evaluate(() => document.dispatchEvent(new Event('saved')))
  const counts = (value: string) => page.locator('output').filter({ hasText: value }).waitFor()
  await edit.waitFor()
  assert.equal(await edit.getAttribute('data-edit-style'), touch ? 'dialog' : 'inline')
  assert.equal(await field.evaluate((el) => el.matches(':focus')), false)
  await field.click()
  await field.dispatchEvent('compositionstart', { data: 'xin' })
  await page.keyboard.press('Enter')
  await page.keyboard.press('ControlOrMeta+s')
  await page.keyboard.press('Escape')
  await counts('0 / 0 / 0 / 0')
  await field.dispatchEvent('compositionend', { data: '新' })
  await field.fill('新建内容')
  await save.click()
  await page.getByRole('alert').waitFor()
  assert.equal(await field.innerText(), '新建内容')
  await counts('1 / 0 / 0 / 0')
  await field.click()
  await page.keyboard.press('End')
  await page.keyboard.insertText('，继续写')
  await page.keyboard.press('ControlOrMeta+s')
  await page.getByText('保存中…').waitFor()
  assert(await save.isDisabled())
  await done()
  await settled.waitFor()
  await page.getByText('新建内容，继续写', { exact: true }).waitFor()
  await counts('2 / 0 / 0 / 0')
  const persisted = await page.locator('pre').textContent()
  assert.equal(JSON.parse(persisted!).root.content[0].content[0].text, '新建内容，继续写')
  await settled.click()
  await edit.waitFor()
  await field.fill('丢弃修改')
  await btn('取消编辑').click()
  await settled.waitFor()
  await page.getByText('新建内容，继续写', { exact: true }).waitFor()
  await next.click()
  await edit.waitFor()
  assert.equal((await field.innerText()).trim(), '')
  await field.fill('   ')
  await save.click()
  await counts('2 / 1 / 1 / 0')
  await page.locator('[data-client-id]').waitFor({ state: 'detached' })
  await next.click()
  await edit.waitFor()
  await field.fill('待切换')
  await save.click()
  await page.getByText('保存中…').waitFor()
  await next.dispatchEvent('click')
  await counts('3 / 1 / 1 / 1')
  await done()
  await btn('收起新建').click()
  await counts('3 / 1 / 2 / 1')
  await btn('收起新建').waitFor()
  await btn('允许收起').click()
  await counts('3 / 2 / 2 / 1')
  assert.equal(await page.locator('pre').textContent(), persisted)
  assert.equal(await page.locator('[data-client-id="4"][inert]').count(), 1)
  assert.equal(await page.evaluate(() => document.body.style.overflow), '')

  // The original composer discards only a single blank paragraph. Other
  // structures are intentional even when the user has not entered text.
  for (const heading of [false, true]) {
    await next.click()
    await edit.waitFor()
    await field.click()
    if (heading) await btn('切换标题').click()
    else await page.keyboard.press('Enter')
    await field.locator(heading ? 'h1' : 'p + p').waitFor()
    await save.click()
    await page.getByText('保存中…').waitFor()
    await done()
    await settled.waitFor()
    const saved = JSON.parse((await page.locator('pre').textContent())!)
    assert.deepEqual(
      saved.root.content,
      heading
        ? [{ type: 'heading', attrs: { level: 1 }, content: [] }]
        : [
            { type: 'paragraph', content: [] },
            { type: 'paragraph', content: [] },
          ],
    )
  }
}
