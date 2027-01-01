import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkMenu(page: Page, touch: boolean) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const trigger = button('打开命令')
  const root = page.locator('#portal [role="menu"]').first()
  const item = (name: string) => page.getByRole('menuitem', { name, exact: true })
  const check = (name: string) => page.getByRole('menuitemcheckbox', { name })
  const radio = (name: string) => page.getByRole('menuitemradio', { name })
  const log = () => page.locator('output').textContent()
  const closed = async () => {
    await page.waitForFunction(() => document.querySelectorAll('[role=menu]').length === 0)
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === '打开命令')
  }
  assert.equal(await page.locator('button button').count(), 0)
  assert.equal(await button('受控').innerText(), '自定义 (M)')
  assert(await button('等待容器').isDisabled())
  assert(await button('禁用').isDisabled())
  assert.equal(await page.getByRole('menu').count(), 0)
  assert.equal((await trigger.boundingBox())?.width, touch ? 44 : 34)
  if (touch) {
    await trigger.tap()
    await item('更多').tap()
    const sub = item('归档')
    await sub.waitFor()
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('[role=menu]')).every(
        (el) => el.getAnimations().length === 0,
      ),
    )
    const box = await sub.boundingBox()
    assert(box && box.x >= 0 && box.x + box.width <= 320 && box.height >= 44, JSON.stringify(box))
    await sub.tap()
    await closed()
    assert.equal(await log(), 'archive')
    return
  }
  await button('受控').click()
  assert.equal(await log(), 'open true')
  assert.equal(await page.getByRole('menu').count(), 0)
  await trigger.press('ArrowDown')
  await root.waitFor()
  await page.waitForFunction(
    () =>
      document.activeElement?.getAttribute('role') === 'menuitem' &&
      document.activeElement.textContent?.includes('编辑'),
  )
  assert(await item('不可用').isDisabled())
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(() => document.activeElement?.textContent === '更多')
  assert(await item('更多').evaluate((el) => el === document.activeElement))
  await page.keyboard.press('ArrowRight')
  await item('归档').waitFor()
  await page.keyboard.press('Escape')
  await item('归档').waitFor({ state: 'detached' })
  await page.waitForFunction(() => document.activeElement?.textContent === '更多')
  assert(await item('更多').evaluate((el) => el === document.activeElement))
  await page.keyboard.press('Escape')
  await closed()
  await trigger.click()
  const ink = () => root.evaluate((el) => getComputedStyle(el).color)
  await check('置顶').click()
  assert.equal(await check('置顶').getAttribute('aria-checked'), 'false')
  await check('等待回传').click()
  assert.equal(await check('等待回传').getAttribute('aria-checked'), 'false')
  await radio('升序').click()
  assert.equal(await radio('升序').getAttribute('aria-checked'), 'true')
  assert.equal(await radio('降序').getAttribute('aria-checked'), 'false')
  assert.equal(await log(), 'open true,pin false,request,asc')
  const light = await ink()
  await page.locator('section').evaluate((el) => {
    el.dataset.wmMode = 'dark'
    el.style.setProperty('--wm-brand', '#115522')
    el.style.setProperty('--wm-accent', '#552299')
  })
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector('[role=menu]')!).getPropertyValue('--wm-accent').trim() ===
      '#552299',
  )
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('[role=menu]')!).color === 'rgba(255, 255, 255, 0.9)',
  )
  assert.notEqual(await ink(), light)
  await item('编辑').click()
  await closed()
  assert.equal(await log(), 'open true,pin false,request,asc,edit')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await trigger.click()
  await root.waitFor()
  assert.equal(await root.evaluate((el) => getComputedStyle(el).animationName), 'none')
  assert.equal(await check('置顶').getAttribute('aria-checked'), 'false')
  await item('查看').click()
  await closed()
  assert.equal(new URL(page.url()).hash, '#done')
  await trigger.click()
  await item('更多').hover()
  await item('归档').click()
  await closed()
  assert.equal(await log(), 'open true,pin false,request,asc,edit,archive')
  await trigger.click()
  await root.waitFor()
  await item('编辑').hover()
  await page.mouse.click(900, 680)
  await root.waitFor({ state: 'detached' })
}
