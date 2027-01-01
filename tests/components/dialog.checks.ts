import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkDialog(page: Page, touch: boolean) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const trigger = button('修改 (E)')
  const dialog = page.getByRole('dialog', { name: '编辑笔记' })
  const inner = page.getByRole('dialog', { name: '历史版本' })
  const close = button('关闭对话框')
  const save = button('保存')
  const input = page.getByRole('textbox', { name: '标题' })
  const log = () => page.locator('output').textContent()
  const done = (ok: boolean) =>
    page.evaluate((ok) => {
      window.dispatchEvent(new CustomEvent('finish', { detail: ok }))
    }, ok)
  const closed = async () => {
    await page.waitForFunction(() => !document.querySelector('[role=dialog]'))
    await page.waitForFunction(() => document.activeElement?.textContent === '修改 (E)')
  }
  const opened = async () => {
    await dialog.waitFor()
    await page.waitForFunction(() => {
      const el = document.querySelector('#portal [role=dialog]')
      return (
        el &&
        !el.getAnimations().length &&
        document.activeElement?.getAttribute('aria-label') === '关闭对话框'
      )
    })
  }
  assert.equal(await page.locator('button button').count(), 0)
  assert(await button('等待容器').isDisabled())
  assert.equal(await page.getByRole('dialog').count(), 0)
  if (touch) {
    await trigger.tap()
    await opened()
    const box = await dialog.boundingBox()
    assert(
      box && box.x === 12 && box.width === 296 && Math.abs(box.y + box.height - 768) < 0.1,
      JSON.stringify(box),
    )
    assert.equal((await close.boundingBox())?.width, 44)
    await input.fill('触控')
    await save.tap()
    await done(true)
    await closed()
    assert.equal(await log(), 'submit 触控,saved')
    return
  }
  await button('受控').click()
  assert.equal(await log(), 'open true')
  assert.equal(await page.getByRole('dialog').count(), 0)
  await trigger.press('Enter')
  await opened()
  assert.equal(
    await dialog.evaluate(
      (el) => document.getElementById(el.getAttribute('aria-describedby')!)?.textContent,
    ),
    '修改后保存',
  )
  await page.keyboard.press('Shift+Tab')
  assert(await save.evaluate((el) => el === document.activeElement))
  await page.keyboard.press('Tab')
  assert(await close.evaluate((el) => el === document.activeElement))
  await button('查看历史').press('Enter')
  await inner.waitFor()
  await page.waitForFunction(() =>
    document.querySelectorAll('[role=dialog]')[1]?.contains(document.activeElement),
  )
  await page.keyboard.press('Escape')
  await page.waitForFunction(
    () =>
      document.querySelectorAll('[role=dialog]').length === 1 &&
      document.activeElement?.textContent === '查看历史',
  )
  assert(await dialog.isVisible())
  await page.locator('section').evaluate((el) => {
    el.dataset.wmMode = 'dark'
    el.style.setProperty('--wm-brand', '#115522')
    el.style.setProperty('--wm-accent', '#552299')
  })
  assert.deepEqual(
    await dialog.evaluate((el) => [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el).getPropertyValue('--wm-accent').trim(),
    ]),
    ['rgb(31, 31, 31)', '#552299'],
  )
  await input.fill('')
  await save.click()
  assert.equal(await log(), 'open true')
  await input.fill('保留此稿')
  await input.press('Enter')
  await page.locator('[role=dialog][aria-busy=true]').waitFor()
  assert((await save.isDisabled()) && (await close.isDisabled()))
  await dialog.locator('form').evaluate((form: HTMLFormElement) => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await page.keyboard.press('Escape')
  await page.mouse.click(4, 4)
  assert.equal(await dialog.getAttribute('data-state'), 'open')
  assert.equal(await log(), 'open true,submit 保留此稿')
  await done(false)
  assert.equal(await dialog.getByRole('alert').innerText(), '保存失败，请重试。')
  assert.equal(await input.inputValue(), '保留此稿')
  assert((await save.isEnabled()) && (await close.isEnabled()))
  await save.click()
  await done(true)
  await closed()
  assert.equal(await log(), 'open true,submit 保留此稿,submit 保留此稿,saved')
  await trigger.click()
  await opened()
  await page.mouse.click(5, 5)
  await closed()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await trigger.click()
  await opened()
  assert.equal(await dialog.evaluate((el) => getComputedStyle(el).animationName), 'none')
  await save.click()
  await button('取消').click()
  await closed()
  await trigger.click()
  await opened()
  await input.fill('新一轮')
  await done(true)
  await page.waitForFunction(() =>
    document.querySelector('output')?.textContent?.endsWith('submit 原稿,saved'),
  )
  assert.equal(await input.inputValue(), '新一轮')
  assert(await save.isEnabled())
  await page.keyboard.press('Escape')
  await closed()
}
