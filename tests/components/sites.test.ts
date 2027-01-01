import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'

for (const engine of [chromium, webkit]) {
  test('应用布局 · 无过渡且触发器未获焦时关闭抽屉仍回焦 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1150, height: 820 },
    })
    page.setDefaultTimeout(6500)
    await page.goto((await serve(t, process.cwd())) + '/components/site-shell/')
    await page.getByRole('slider', { name: '调整预览宽度百分比' }).press('Home')
    const frame = page.frameLocator('iframe')
    const opener = frame.getByRole('button', { name: '打开侧边栏' })
    const drawer = frame.getByRole('dialog')
    await opener.waitFor()
    // WebKit pointer activation can leave the document body focused. Exercise that path in both engines.
    await opener.evaluate((button) => {
      if (!(button instanceof HTMLButtonElement)) throw new Error('侧栏触发器应为原生按钮')
      const doc = button.ownerDocument
      if (doc.activeElement instanceof HTMLElement) doc.activeElement.blur()
      button.click()
    })
    await drawer.waitFor()
    assert.equal(await drawer.evaluate((el) => el.getAnimations().length), 0)
    await page.keyboard.press('Escape')
    await drawer.waitFor({ state: 'hidden' })
    assert(await opener.evaluate((el) => el.ownerDocument.activeElement === el))
  })

  test('应用布局 · 隔离预览、宽度重置与状态保留 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1150, height: 820 }, colorScheme: 'light' })
    page.setDefaultTimeout(6500)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto((await serve(t, process.cwd())) + '/components/site-shell/')
    const frame = page.frameLocator('iframe')
    const draft = frame.getByLabel('页面草稿')
    await draft.fill('移动中的文字')
    const title = await page.title()
    await frame.getByRole('link', { name: '组件', exact: true }).click()
    const slider = page.getByRole('slider', { name: '调整预览宽度百分比' })
    assert.equal(await draft.evaluate((el) => el.ownerDocument.defaultView!.innerWidth), 990)
    await slider.press('Home')
    const opener = frame.getByRole('button', { name: '打开侧边栏' })
    await opener.waitFor()
    assert.equal(await draft.evaluate((el) => el.ownerDocument.defaultView!.innerWidth), 297)
    const heading = frame.getByText('SiteTemplate', { exact: true })
    const text = await heading.evaluate((el) => {
      const bounds = el.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(el)
      const glyphs = range.getBoundingClientRect()
      el.textContent = 'SiteTemplate'.repeat(20)
      const clipped = el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis'
      const fits =
        el.ownerDocument.documentElement.scrollWidth === el.ownerDocument.documentElement.clientWidth
      el.textContent = 'SiteTemplate'
      return { fits, clipped, room: bounds.height > glyphs.height }
    })
    assert.deepEqual(text, { fits: true, clipped: true, room: true })
    // A click inside the scaled frame is relative to its parent’s animated left edge.
    const settle = async () =>
      page.locator('.site-viewport').evaluate(async (el) => {
        await Promise.all(el.getAnimations().map((animation) => animation.finished))
      })
    await settle()
    await opener.click()
    await frame.getByRole('dialog').getByRole('link', { name: '组件' }).waitFor()
    assert.equal(await frame.locator('a[aria-current=page]').innerText(), '组件')
    await page.getByRole('button', { name: '重置预览宽度百分比' }).click()
    await frame.getByRole('complementary').waitFor()
    assert.equal(await slider.inputValue(), '100')
    assert.equal(await draft.inputValue(), '移动中的文字')
    await settle()
    await frame.getByRole('button', { name: '切换到浅色主题' }).click()
    await frame.getByRole('button', { name: '切换到深色主题' }).click()
    await frame.getByRole('button', { name: '切换到跟随系统主题' }).waitFor()
    assert.equal(await page.title(), title)
    assert.notEqual(await page.locator('html').getAttribute('data-wm-mode'), 'dark')
    assert.equal(
      await page.locator('.site-viewport').evaluate((el) => getComputedStyle(el).transitionDuration),
      '0.18s',
    )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(
      await page.locator('iframe').evaluate((el) => getComputedStyle(el).transitionDuration),
      '0s',
    )
    assert.deepEqual(errors, [])
  })
}

for (const engine of [chromium, webkit]) {
  test('轻量页面 · 全宽标题、分栏与独立主题 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1150, height: 820 } })
    const requests: string[] = []
    page.on('request', (r) => requests.push(r.url()))
    await page.goto((await serve(t, process.cwd())) + '/components/mini-site/')
    const frame = page.frameLocator('iframe')
    const heading = frame.getByRole('heading', { name: '单页站壳' })
    await heading.waitFor()
    assert.equal(await frame.locator('aside,dialog,[data-sidebar-variant]').count(), 0)
    assert.equal(
      requests.some((url) => /site-shell/i.test(url)),
      false,
    )
    const layout = () =>
      heading.evaluate((el) => {
        const [a, b] = el.ownerDocument.querySelectorAll('section')
        const view = el.ownerDocument.defaultView!
        return [
          el.getBoundingClientRect().top,
          el.getBoundingClientRect().left,
          view.getComputedStyle(el).fontSize,
          a!.offsetTop === b!.offsetTop,
        ]
      })
    assert.deepEqual(await layout(), [150, 15, '49.5px', true])
    await frame.getByRole('button', { name: 'GitHub 仓库' }).waitFor()
    await frame.getByRole('button', { name: '切换到浅色主题' }).press('Enter')
    await page.getByRole('slider', { name: '调整预览宽度百分比' }).press('Home')
    await page.frame({ url: /preview\.html\?mini/ })!.waitForFunction(() => innerWidth === 297)
    assert.deepEqual(await layout(), [144, 12, '32px', false])
    await frame.getByRole('button', { name: '切换到深色主题' }).waitFor()
  })
}

for (const engine of [chromium, webkit]) {
  test('页面预览 · 缩至窄屏时逐帧保持在容器内 · ' + engine.name(), async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    for (const name of ['site-shell', 'mini-site']) {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 900 },
        reducedMotion: 'no-preference',
      })
      await page.goto(origin + '/components/' + name + '/')
      const frame = page.locator('.site-viewport')
      await frame.waitFor()
      assert((await frame.evaluate((el) => el.clientWidth)) > 320)
      await page.setViewportSize({ width: 320, height: 900 })
      const overflow = await frame.evaluate(async (el) => {
        let excess = 0
        do {
          excess = Math.max(
            excess,
            el.clientWidth - el.parentElement!.clientWidth,
            document.documentElement.scrollWidth - innerWidth,
          )
          await new Promise(requestAnimationFrame)
        } while (el.getAnimations().length > 0)
        return excess
      })
      assert.equal(overflow, 0, name)
      await page.close()
    }
  })
}
