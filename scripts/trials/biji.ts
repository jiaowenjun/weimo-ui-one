import assert from 'node:assert/strict'
import type { Page, Locator } from 'playwright'
import { checkMetricColors, trial, measure } from './host.ts'

const base = process.argv.includes('--wdf') ? 'biji-wdf' : 'biji'
const legacy = process.argv.includes('--legacy')
const full = process.argv.includes('--full')
async function workspace(page: Page) {
  await page.addInitScript((base) => {
    localStorage.setItem(base === 'biji' ? 'biji-wdf-react.auth' : 'biji-react.auth', 'other')
    localStorage.setItem(base + '-react.auth', 'trial')
  }, base)
  let branch = '日记'
  let deleted = false
  const node = (tag: string, children: object[] = []) => ({
    label: tag.split('/').at(-1),
    tag,
    children,
    item_count: 1,
  })
  const prefix = legacy ? 'https://weimo.ink/api/' : '**/' + base + '/api/'
  await page.route(prefix + '**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (!legacy) {
      assert.equal(url.origin, new URL(page.url()).origin)
      assert.equal(request.headers().authorization, 'Bearer trial')
      if (url.pathname.includes('/memo/')) assert.equal(request.headers()['x-biji-wdf'], '1')
    }
    const path = decodeURIComponent(url.pathname.slice(url.pathname.indexOf('/api/') + 4))
    const reply = (json: unknown) =>
      route.fulfill({
        json,
        headers: {
          'access-control-allow-origin': new URL(page.url()).origin,
          'access-control-allow-credentials': 'true',
        },
      })
    switch (path) {
      case '/me':
        return reply({
          username: 'trial',
          nickname: '试接用户',
          login_name: 'trial',
          has_login_password: false,
        })
      case '/me/stats':
        return reply({ note_count: 3, tag_count: 5, word_count: 10, daily_note_count: [] })
      case '/memo/search':
        return reply({ items: [], next_cursor: null, has_more: false, total_count: 0 })
      case '/tag/meta':
        return reply({
          ...node('', [
            node('写作', deleted ? [] : [node('写作/' + branch, [node('写作/' + branch + '/晨间')])]),
            node('阅读', [node('阅读/日记')]),
          ]),
          untagged_count: 1,
        })
      case '/tag/写作|日记':
        assert.equal(request.method(), 'PUT')
        assert.deepEqual(request.postDataJSON(), { new_tag: '写作/周记' })
        branch = '周记'
        return reply('写作/周记')
      case '/tag/写作|周记':
        assert.equal(request.method(), 'DELETE')
        deleted = true
        return reply('写作/周记')
      default:
        throw Error(path)
    }
  })
}

await trial(
  base,
  async (page, touch, record, shot) => {
    const sidebar = page.locator('.biji-side-bar')
    const tags = sidebar.locator('.biji-side-bar__tags')
    const nav = sidebar.locator('.biji-side-bar__nav')
    const activate = (el: Locator) => (touch ? el.tap() : el.press('Enter'))
    const button = (name: string) => sidebar.getByRole('button', { name, exact: true })
    const menu = (tag: string) => button(tag + ' 更多操作')
    await menu('写作').and(page.locator(':enabled')).waitFor()
    const one = (await tags.locator('[data-wm-ui]').count()) > 0
    assert.equal(one, process.argv.includes('--one'))
    record.ready = await page.evaluate(() => performance.now())
    assert.equal(await nav.locator('[aria-haspopup=menu]').count(), 0)
    assert.equal(await menu('未标签').count(), 0)
    await activate(button('展开 全部笔记'))
    await activate(button('有标题'))
    await activate(button('展开 写作'))
    await activate(button('展开 日记'))
    const leaf = tags.getByRole('button', { name: /^晨间/ }).first()
    if (full && touch) {
      // 直接触摸可见行，避免 locator.tap 在展开动画期间将行滚动到中央。
      await leaf.waitFor()
      await tags.evaluate(async (el) => {
        await Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished))
      })
      const body = sidebar.locator('.biji-side-bar__body')
      const offset = await body.evaluate((el) => el.scrollTop)
      const bounds = await measure(leaf)
      assert(bounds.y > 0 && bounds.y + bounds.height < 850)
      await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      await tags.locator('[data-selected] > button[data-tag="写作/日记/晨间"]').waitFor()
      record.scrollAfterTouch = await body.evaluate((el) => el.scrollTop)
      assert.equal(record.scrollAfterTouch, offset)
    } else await activate(leaf)
    const selected = tags.locator(
      '.tag-tree__row[data-selected] .tag-tree__row-body, [data-selected]:has(>button[data-tag])',
    )
    await selected.getByText('晨间', { exact: true }).waitFor()
    await selected.evaluate(async (el) => {
      await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished))
    })
    await shot('selected', sidebar)
    const row = await measure(selected)
    record.row = row
    assert.equal(row.fontSize, '15px')
    assert.equal(row.height, one && touch ? 44 : 40)
    assert.equal(row.borderRadius, '8px')
    assert.equal(row.width, 207)
    assert.equal(row.boxShadow, 'none')
    if (one) assert.equal(row.backgroundColor, touch ? 'rgb(38, 38, 38)' : 'rgb(241, 240, 238)')
    const left = await measure(sidebar.locator('.biji-side-bar__identity'))
    for (const section of [nav, tags]) {
      const first = await measure(section.locator('.tag-tree__select,button[data-tag]').first())
      assert.equal(first.x, left.x)
    }
    if (full) {
      const path = page.getByRole('navigation', { name: '当前标签' })
      await path.getByText('晨间', { exact: true }).waitFor()
      await activate(path.getByRole('button', { name: '日记' }))
      await page.locator('[data-selected] > button[data-tag="写作/日记"]').waitFor()
      await activate(leaf)
      await path.getByText('晨间', { exact: true }).waitFor()
    }
    const stats = sidebar.getByRole('region', { name: '笔记统计' })
    record.stats = await measure(stats)
    const grid = stats.getByLabel('日期热力图')
    if (process.argv.includes('--preview7') || process.argv.includes('--release')) {
      record.metrics = await checkMetricColors(stats.getByText('笔记', { exact: true }), grid, touch)
      record.grid = await measure(grid)
    }
    if (full) {
      for (const n of ['3', '10', '0']) await stats.getByText(n, { exact: true }).first().waitFor()
      assert.equal(await grid.locator('[data-date]').count(), 91)
      const today = grid.locator('[aria-current=date]')
      await activate(today)
      await activate(page.getByRole('button', { name: '清除日期筛选' }))
      if (!(await selected.getByText('晨间', { exact: true }).isVisible())) await activate(leaf)
    }
    const start = await page.evaluate(() => performance.now())
    await activate(menu('日记'))
    await page.getByRole('menuitem', { name: '重命名' }).waitFor()
    record.openMs = (await page.evaluate(() => performance.now())) - start
    await shot('menu', page.locator('body'))
    await page.keyboard.press('Escape')
    await page.getByRole('menu').waitFor({ state: 'hidden' })
    await menu('日记').and(page.locator(':focus')).waitFor()
    record.esc = await menu('日记').evaluate((el) => el === document.activeElement)
    assert.equal(record.esc, true)
    await activate(menu('日记'))
    await activate(page.getByRole('menuitem', { name: '重命名' }))
    const input = page.getByRole('textbox', { name: '编辑标签' })
    assert.equal(await input.inputValue(), '写作/日记')
    await input.fill('写作/周记')
    await input.press('Enter')
    await input.waitFor({ state: 'hidden' })
    await menu('周记').and(page.locator(':enabled')).waitFor()
    await tags.locator('[data-removing]').first().waitFor({ state: 'detached' })
    await selected.getByText('晨间', { exact: true }).waitFor()
    if (one) assert.equal(await leaf.getAttribute('data-tag'), '写作/周记/晨间')
    await shot('renamed', sidebar)
    const changes: string[] = []
    page.on('request', (req) => {
      if (req.method() === 'DELETE') changes.push(req.url())
    })
    for (const confirm of [false, true]) {
      page.once('dialog', async (d) => {
        assert.equal(d.type(), 'confirm')
        assert.match(d.message(), /写作\/周记/)
        if (confirm) await d.accept()
        else await d.dismiss()
      })
      await activate(menu('周记'))
      const remove = page.getByRole('menuitem', { name: '删除' })
      if (touch || !one) await activate(remove)
      else {
        await page.getByRole('menuitem', { name: '重命名' }).and(page.locator(':focus')).waitFor()
        await page.keyboard.press('ArrowDown')
        await remove.and(page.locator(':focus')).waitFor()
        await page.keyboard.press('Enter')
      }
      await page.getByRole('menu').waitFor({ state: 'hidden' })
      if (!confirm) {
        assert.equal(changes.length, 0)
        await menu('周记').waitFor()
        if (one) await menu('周记').and(page.locator(':focus')).waitFor()
        await tags.locator('[data-removing]').first().waitFor({ state: 'detached' })
      }
    }
    await menu('周记').waitFor({ state: 'detached' })
    assert.equal(changes.length, 1)
    if (one) await tags.locator('button[data-tag="写作"]:focus').waitFor()
    await shot('deleted', sidebar)
    record.focus = await page.evaluate(
      () => document.activeElement?.getAttribute('data-tag') ?? document.activeElement?.tagName,
    )
    if (one) assert.equal(await page.locator(':focus').getAttribute('data-tag'), '写作')
    await activate(button('展开 阅读'))
    await menu('日记').waitFor()
  },
  'me',
  workspace,
)

await trial(
  base,
  async (page, touch, record, shot) => {
    const sidebar = page.locator('.biji-side-bar')
    const menu = sidebar.getByRole('button', { name: '文学 更多操作' }).and(page.locator(':enabled'))
    await menu.waitFor()
    const one = process.argv.includes('--one')
    assert.equal((await sidebar.locator('[data-wm-ui]').count()) > 0, one)
    if (touch) await menu.tap()
    else await menu.press('Enter')
    await page.getByRole('menuitem', { name: '重命名' }).waitFor()
    record.actions = await page.getByRole('menuitem').allTextContents()
    assert.equal(await page.getByRole('menuitem', { name: '删除' }).count(), one ? 0 : 1)
    await page.getByRole('menuitem', { name: '重命名' }).click()
    const input = page.getByRole('textbox', { name: '编辑标签' })
    await input.fill('文集')
    await input.press('Enter')
    await sidebar.getByRole('button', { name: '文集 更多操作' }).waitFor()
    await shot('guest', sidebar)
    if (touch) {
      await page.setViewportSize({ width: 390, height: 844 })
      const open = page.locator('.weimo-site-template__sidebar-trigger, button[aria-label="打开侧边栏"]')
      await open.tap()
      const drawer = page.getByRole('dialog')
      await drawer.waitFor()
      const trigger = drawer.getByRole('button', { name: '文集 更多操作' })
      await trigger.tap()
      const popup = page.getByRole('menu')
      await popup.waitFor()
      await shot('drawer', page.locator('body'))
      const bounds = await measure(popup)
      assert(bounds.x >= 0 && bounds.x + bounds.width <= 390)
      await page.keyboard.press('Escape')
      await popup.waitFor({ state: 'hidden' })
      await trigger.and(page.locator(':focus')).waitFor()
      if (full) {
        await trigger.tap()
        await popup.getByRole('menuitem', { name: '重命名' }).tap()
        // 选中重命名时宿主收起原生抽屉，再由标签选择器接管焦点。
        await page.locator('dialog[open]').waitFor({ state: 'detached' })
        const rename = page.getByRole('textbox', { name: '编辑标签' })
        assert.equal(await rename.inputValue(), '文集')
        await rename.fill('文集新版')
        await rename.press('Enter')
        await rename.waitFor({ state: 'hidden' })
        await open.tap()
        await drawer.getByRole('button', { name: '文集新版 更多操作' }).waitFor()
      }
      await drawer.getByRole('button', { name: /^文集/ }).first().tap()
      await drawer.waitFor({ state: 'hidden' })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
    }
    if (full) {
      await page.getByRole('button', { name: '新建笔记' }).click()
      const editor = page.locator('[contenteditable=true]').first()
      await editor.fill('游客本地草稿')
      await page.getByRole('button', { name: '保存编辑' }).click()
      await page.locator('[data-client-id]').waitFor({ state: 'detached' })
      await page.getByText('游客本地草稿', { exact: true }).waitFor()
      assert.equal(await page.getByText('游客本地草稿', { exact: true }).count(), 1)
    }
  },
  'guest',
)
