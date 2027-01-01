import assert from 'node:assert/strict'
import type { Page, Locator } from 'playwright'
import { trial, measure } from './host.ts'

async function workspace(page: Page) {
  await page.addInitScript(() => localStorage.setItem('biji-react.auth', 'trial'))
  let branch = '日记'
  let deleted = false
  const node = (tag: string, children: object[] = []) => ({
    label: tag.split('/').at(-1),
    tag,
    children,
    item_count: 1,
  })
  await page.route('https://weimo.ink/api/**', async (route) => {
    const request = route.request()
    const path = decodeURIComponent(new URL(request.url()).pathname.slice(4))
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
  'biji',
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
    await activate(leaf)
    const selected = tags.locator(
      '.tag-tree__row[data-selected] .tag-tree__row-body, [data-selected]:has(>button[data-tag])',
    )
    await selected.getByText('晨间', { exact: true }).waitFor()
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
    await menu('周记').waitFor()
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
      await activate(page.getByRole('menuitem', { name: '删除' }))
      await page.getByRole('menu').waitFor({ state: 'hidden' })
      if (!confirm) {
        assert.equal(changes.length, 0)
        await menu('周记').waitFor()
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
  'biji',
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
      const open = page.locator('.weimo-site-template__sidebar-trigger')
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
      await drawer.getByRole('button', { name: /^文集/ }).first().tap()
      await drawer.waitFor({ state: 'hidden' })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
    }
  },
  'guest',
)
