import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkActions(page: Page) {
  const control = (name: string) => page.getByRole('button', { name, exact: true })
  const primary = control('新建')
  const icon = control('打开菜单')
  const remove = control('移除待读')
  const focused = (name: string) => control(name).evaluate((el) => document.activeElement === el)
  const tab = () => page.keyboard.press('Tab')
  assert.equal(await primary.getAttribute('type'), 'button')
  assert.match((await primary.getAttribute('class')) ?? '', /\bcustom\b/)
  assert.equal(await page.locator('button button').count(), 0)
  assert.equal(await remove.getAttribute('type'), 'button')
  assert(await control('已读').isDisabled())
  assert(await control('移除已读').isDisabled())
  assert(await control('分享笔记').isVisible())
  assert.equal(await icon.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)')
  await primary.focus()
  await page.keyboard.press('Enter')
  await tab()
  assert(await focused('打开菜单'))
  assert.deepEqual(
    await icon.evaluate((el) => {
      const s = getComputedStyle(el)
      return [s.outlineStyle, s.outlineWidth, s.outlineOffset]
    }),
    ['solid', '2px', '3px'],
  )
  await page.keyboard.press('Space')
  await tab()
  assert(await focused('待读'))
  await page.keyboard.press('Enter')
  await tab()
  assert(await focused('移除待读'))
  await page.keyboard.press('Space')
  assert.equal(await page.locator('output').textContent(), 'main,icon,tag,remove')
  await tab()
  assert(await focused('提交'))
  await page.keyboard.press('Enter')
  await control('移除已读').evaluate((el) => (el as HTMLButtonElement).click())
  assert.equal(await page.locator('output').textContent(), 'main,icon,tag,remove,submit')
  await control('收藏').click()
  await control('移除收藏').waitFor({ state: 'hidden' })
  await tab()
  assert(await focused('下一项'))
  await control('收藏').click()
  assert(await control('移除收藏').isEnabled())
}

export async function checkColors(page: Page) {
  const main = page.locator('button.custom')
  const local = page.locator('section button')
  const read = () =>
    main.evaluate((el) => {
      const style = getComputedStyle(el)
      return [style.color, style.backgroundColor, style.outlineColor, style.transitionDuration]
    })
  const localColor = () => local.evaluate((el) => getComputedStyle(el).backgroundColor)
  const blue = await localColor()
  await main.focus()
  const colors = new Set<string>()
  for (const mode of ['light', 'dark']) {
    const samples = []
    for (const brand of ['orange', 'orange-blue', 'blue']) {
      await page
        .locator('form')
        .evaluate((el, options) => Object.assign(el.dataset, options), { wmMode: mode, wmBrand: brand })
      const [fg, bg, ring, duration] = await read()
      assert(bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== fg)
      assert.equal(duration, '0s')
      assert.equal(await localColor(), blue)
      assert(await main.evaluate((el) => document.activeElement === el))
      colors.add(bg)
      samples.push({ bg, ring })
    }
    assert.equal(samples[0]?.bg, samples[1]?.bg)
    assert.equal(samples[1]?.ring, samples[2]?.ring)
    assert.notEqual(samples[0]?.ring, samples[1]?.ring)
  }
  assert.equal(colors.size, 4)
  const glass = page.getByRole('button', { name: '分享笔记' })
  const blur = () => glass.evaluate((el) => getComputedStyle(el).backdropFilter)
  assert.match(await blur(), /blur/)
  await page.emulateMedia({ forcedColors: 'active' })
  assert.equal(await blur(), 'none')
  assert(
    await main.evaluate((el) => {
      const s = getComputedStyle(el)
      return s.outlineStyle === 'solid' && s.borderColor !== 'rgba(0, 0, 0, 0)'
    }),
  )
  await page.emulateMedia({ forcedColors: 'none' })
  // Drop only the progressive enhancement, as a browser without backdrop-filter would.
  const removed = await page.evaluate(() => {
    for (const sheet of document.styleSheets) {
      const index = [...sheet.cssRules].findIndex(
        (rule) => rule instanceof CSSSupportsRule && rule.conditionText.includes('backdrop-filter'),
      )
      if (index !== -1) {
        sheet.deleteRule(index)
        return true
      }
    }
    return false
  })
  assert(removed)
  assert.equal(await blur(), 'none')
  assert.match(await glass.evaluate((el) => getComputedStyle(el).backgroundColor), /^rgb\(/)
}
