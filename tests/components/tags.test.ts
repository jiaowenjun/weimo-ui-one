import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' · 标签树三级选中行沿用原站单层圆角底色', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(4000)
    await page.goto(origin + '/components/tree/')
    const tree = page.getByRole('group', { name: '标签导航' })
    for (const tag of ['研究', '研究/论文', '研究/论文/已发表']) {
      await tree.locator('[data-tag="' + tag + '"]').click()
    }
    await page.mouse.move(0, 0)
    const selected = tree.locator('[data-selected]')
    for (const [colorScheme, background, ink] of [
      ['dark', 'rgb(38, 38, 38)', 'rgb(250, 250, 250)'],
      ['light', 'rgb(241, 240, 238)', 'rgb(23, 23, 23)'],
    ] as const) {
      await page.emulateMedia({ colorScheme })
      const row = await selected.evaluate((el) => {
        const style = getComputedStyle(el)
        const start = el.closest('[role="group"]')!.getBoundingClientRect().left
        return {
          inset: el.getBoundingClientRect().left - start,
          radius: style.borderRadius,
          shadow: style.boxShadow,
          background: style.backgroundColor,
        }
      })
      assert.deepEqual(row, { inset: 42, radius: '8px', shadow: 'none', background })
      assert.equal(await selected.getByText('已发表').evaluate((el) => getComputedStyle(el).color), ink)
    }
  })

  test(engine.name() + ' · 纯导航的图标、计数、箭头和层级线保持中性灰', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(origin + '/components/tree/')
    const tree = page.getByRole('group', { name: '标签导航' })
    await tree.evaluate((el) => el.parentElement!.style.setProperty('--wm-tree-font-size', '15px'))
    assert.equal(await tree.evaluate((el) => getComputedStyle(el).fontSize), '15px')
    const parent = tree.locator('[data-tag="研究"]')
    await parent.click()
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      const dark = colorScheme === 'dark'
      const muted = dark ? 'rgb(163, 163, 163)' : 'rgb(99, 99, 99)'
      const colors = await parent.evaluate((el) => [
        getComputedStyle(el.querySelector('svg')!).color,
        getComputedStyle(el.lastElementChild!).color,
        getComputedStyle(el.nextElementSibling!).color,
        getComputedStyle(el.closest('li')!.querySelector('ul')!, '::before').borderInlineStartColor,
      ])
      assert.deepEqual(colors, [muted, muted, muted, dark ? 'rgb(71, 71, 71)' : 'rgb(224, 224, 224)'])
    }
  })

  for (const entry of ['tree', 'breadcrumb']) {
    test(engine.name() + ' · ' + entry + ' 菜单只消费第一次 Esc，宿主能收到下一次', async (t) => {
      const origin = await serve(t, process.cwd())
      const browser = await engine.launch()
      t.after(() => browser.close())
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
      page.setDefaultTimeout(5000)
      await page.goto(origin + '/components/' + entry + '/')
      if (entry === 'tree') {
        const examples = page.locator('#examples')
        await examples.locator('summary').tap()
        await examples.getByRole('button', { name: '笔记标签', exact: true }).tap()
      }
      const trigger =
        entry === 'tree'
          ? page.locator('#examples .sample').getByRole('button', { name: '写作 更多操作' })
          : page
              .getByRole('region', { name: '标签路径', exact: true })
              .getByRole('button', { name: '展开省略的面包屑层级' })
      await trigger.tap()
      await page.getByRole('menu').waitFor()
      await page.evaluate(() => {
        document.addEventListener('keydown', (event) => {
          if (event.key === 'Escape') document.body.dataset.dismissed = 'true'
        })
      })
      await page.keyboard.press('Escape')
      await trigger.and(page.locator(':focus')).waitFor()
      assert.equal(await page.locator('body').getAttribute('data-dismissed'), null)
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('body').getAttribute('data-dismissed'), 'true')
    })
  }

  test(engine.name() + ' · 分面筛选、笔记管理、完整路径与标签联动', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'light' })
    page.setDefaultTimeout(5000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const region = (name: string) => page.getByRole('region', { name, exact: true })
    const install = page.locator('summary').filter({ hasText: '按需安装' })
    const examples = page.locator('#examples')
    const linked = region('与标签树联动')
    const selectExample = (name: string) => examples.getByRole('button', { name, exact: true }).click()
    const checkWidths = async () => {
      for (const width of [320, 390, 699, 700, 1024]) {
        await page.setViewportSize({ width, height: 844 })
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      }
    }
    const checkPage = async (name: string) => {
      await page.goto(origin + '/components/' + name + '/')
      await linked.waitFor()
      assert.equal(await page.locator('details[open]').count(), 0)
      assert.equal(await page.getByRole('button', { name: /^重置/ }).count(), 0)
      await checkWidths()
      await install.click()
      assert((await page.locator('.command').innerText()).endsWith('/r/' + name + '.json'))
      assert.equal((await page.request.get(origin + '/r/' + name + '.json')).status(), 200)
      await install.click()
      await examples.locator('summary').click()
      await page.getByLabel('组件目录').fill('@/parts')
      const source = examples.locator('pre')
      assert((await source.innerText()).includes('@/parts/weimo/' + name))
      await selectExample('路径联动')
      assert.match(await source.innerText(), /@\/parts\/weimo\/tree/)
      assert.match(await source.innerText(), /@\/parts\/weimo\/breadcrumb/)
      await checkWidths()
      await examples.locator('summary').click()

      // 两个入口共用原 TagTree 场景。核对布局、初始分支和两个方向的联动。
      const nav = linked.locator('nav')
      const panel = linked.locator(':scope > div')
      const path = nav.locator('[title]')
      const selected = linked.locator('[data-tag][aria-current]')
      const bounds = await panel.boundingBox()
      const crumb = await nav.boundingBox()
      assert(bounds && crumb)
      assert.equal(bounds.width, 380)
      assert.equal(bounds.height, 226)
      assert.equal(crumb.height, 30)
      assert.equal(bounds.y - crumb.y - crumb.height, 20)
      assert.deepEqual(await path.allTextContents(), ['写作'])
      assert.equal(await selected.getAttribute('data-tag'), '写作')
      assert.deepEqual(
        await linked
          .locator('[data-tag]')
          .evaluateAll((buttons) => buttons.map((b) => b.getAttribute('data-tag'))),
        ['写作', '写作/日记', '写作/灵感', '研究', '归档'],
      )
      await linked.locator('[data-tag="写作/日记"]').click()
      await linked.locator('[data-tag="写作/日记/晨间"]').click()
      assert.deepEqual(await path.allTextContents(), ['写作', '日记', '晨间'])
      await nav.getByText('写作').click()
      assert.equal(await selected.getAttribute('data-tag'), '写作')
      await linked.locator('[data-tag="研究"]').click()
      await linked.locator('[data-tag="写作/日记"]').waitFor({ state: 'detached' })
      assert.deepEqual(await path.allTextContents(), ['研究'])
    }
    await checkPage('tree')
    const facets = region('分面筛选')
    const fiction = facets.locator('[data-tag="book/year/2020/fiction"]')
    await fiction.click()
    assert.equal(await facets.locator('output').innerText(), 'book/year/2020/fiction')
    await fiction.click()
    assert.equal(await facets.locator('output').innerText(), '全部作品')
    assert.equal(await facets.locator('[aria-haspopup]').count(), 0)
    await examples.locator('summary').click()
    await selectExample('笔记标签')
    const notes = examples.locator('.sample')
    const button = (name: string) => notes.getByRole('button', { name, exact: true })
    await button('展开 阅读').click()
    assert.equal(await notes.getByText('日记', { exact: true }).count(), 2)
    await notes.locator('[data-tag="阅读/日记"]').click()
    assert.equal(await notes.locator('output').innerText(), '阅读/日记')
    await notes.locator('[data-tag="写作/日记"]').waitFor({ state: 'detached' })
    await button('日记 更多操作').click()
    await page.getByRole('menuitem', { name: '重命名' }).click()
    await notes.getByLabel('标签名称').fill('札记')
    await button('保存').click()
    await notes.locator('[data-tag="阅读/札记"][aria-current]').waitFor()
    await button('札记 更多操作').click()
    await page.getByRole('menuitem', { name: '删除' }).click()
    await notes.locator('[data-tag="阅读/札记"]').waitFor({ state: 'detached' })
    assert.equal(await notes.locator('output').innerText(), '未选择')
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-tag') === '阅读')
    await checkPage('breadcrumb')
    for (const name of ['标签路径', '图书分类路径', '当前笔记路径']) {
      assert.equal(await page.getByRole('navigation', { name, exact: true }).count(), 1, name)
    }
    const levels = region('自定义层级')
    assert.equal(await levels.locator('output').innerText(), 'book/year/2020/fiction')
    assert.equal(await levels.locator('li').count(), 2)
    const widths = await levels.getByRole('button', { name: '图书' }).evaluate(async (button) => {
      const nav = button.closest('nav')!
      const start = nav.offsetWidth
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
      const motion = nav.getAnimations()[0]!
      motion.currentTime = 90
      const mid = nav.offsetWidth
      motion.finish()
      return { start, mid, end: nav.offsetWidth }
    })
    assert(widths.start > widths.mid && widths.mid > widths.end)
    assert.equal(await levels.locator('output').innerText(), 'book')
    const path = region('标签路径')
    const trigger = path.getByRole('button', { name: '展开省略的面包屑层级' })
    await trigger.press('Enter')
    await page.getByRole('menu').waitFor()
    await page.keyboard.press('Escape')
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('aria-label') === '展开省略的面包屑层级',
    )
    assert.equal(await path.getByRole('button', { name: '重置标签路径' }).count(), 0)
    await trigger.click()
    await page.getByRole('menuitem', { name: '旅行' }).click()
    assert.equal(await path.locator('output').innerText(), '写作/散文/旅行')
    await path.getByRole('button', { name: '重置标签路径' }).click()
    await trigger.waitFor()
    assert.equal(await path.locator('output').innerText(), '写作/散文/旅行/西南/大理')
    assert.deepEqual(errors, [])
  })
}
