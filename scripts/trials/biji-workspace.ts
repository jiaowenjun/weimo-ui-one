import assert from 'node:assert/strict'
import type { Page, Locator } from 'playwright'
import { trial, measure } from './host.ts'

const base = process.argv.includes('--wdf') ? 'biji-wdf' : 'biji'
const one = process.argv.includes('--one')
const failures = one && !process.argv.includes('--compare')
const utc = [2026, 200, 12, 30, 0, 0, 0, 0, 0]
function memo(id: number, text: string) {
  return {
    id,
    ct_utc: utc,
    mt_utc: utc,
    content: {
      schema: 'weimo.document',
      version: 1,
      root: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
    },
    tags: ['随笔'],
    refs: id === 1 ? ['2'] : [],
    referenced_by: id === 2 ? ['1'] : [],
  }
}
async function prepare(page: Page, restore = true) {
  if (restore)
    await page.addInitScript((base) => localStorage.setItem(base + '-react.auth', 'trial'), base)
  const items = [memo(1, '首条正文'), memo(2, '引用原文')]
  let initialTries = 0
  let paginate = restore
  let pageTries = 0
  const failed = new Set<string>()
  await page.route('**/' + base + '/api/**', async (route) => {
    const r = route.request()
    const url = new URL(r.url())
    const path = url.pathname.slice(('/' + base + '/api').length)
    assert.equal(url.origin, new URL(page.url()).origin)
    if (path === '/auth/login' && !restore) {
      assert.equal(r.method(), 'POST')
      assert.equal(r.postDataJSON().password, 'test-password')
      return route.fulfill({ json: { token: 'trial', token_type: 'bearer' } })
    }
    assert.equal(r.headers().authorization, 'Bearer trial')
    if (path.startsWith('/memo')) assert.equal(r.headers()['x-biji-wdf'], '1')
    const reply = (json: unknown) => route.fulfill({ json })
    switch (path) {
      case '/me':
        return reply({
          username: 'trial',
          nickname: '试接用户',
          login_name: 'trial',
          has_login_password: false,
        })
      case '/me/stats':
        return reply({ note_count: 2, tag_count: 1, word_count: 8, daily_note_count: [] })
      case '/tag/meta':
        return reply({
          tag: '',
          label: '',
          children: [{ tag: '随笔', label: '随笔', item_count: 2, children: [] }],
          untagged_count: 0,
          item_count: 2,
        })
      case '/memo/search':
        if (restore && ++initialTries <= 2)
          return route.fulfill({ status: 503, json: { error: 'unavailable' } })
        if (paginate) {
          if (!r.postDataJSON().cursor)
            return reply({ items, next_cursor: 'cursor2', has_more: true, total_count: 3 })
          assert.equal(r.postDataJSON().cursor, 'cursor2')
          if (++pageTries <= 2) return route.fulfill({ status: 503, json: { error: 'unavailable' } })
          paginate = false
          return reply({
            items: [memo(9, '下页正文')],
            next_cursor: null,
            has_more: false,
            total_count: 3,
          })
        }
        return reply({ items, next_cursor: null, has_more: false, total_count: items.length })
      case '/memo':
      case '/memo/1': {
        const update = path === '/memo/1'
        assert.equal(r.method(), update ? 'PUT' : 'POST')
        const data = r.postDataJSON()
        assert.equal(data.content.schema, 'weimo.document')
        assert.equal(data.content.version, 1)
        if ((update || !data.refs?.length) && failures && !failed.has(path)) {
          failed.add(path)
          return route.fulfill({ status: 503, json: { error: 'unavailable' } })
        }
        const id = update ? 1 : items.length + 1
        if (update) Object.assign(items[0]!, data)
        else items.push({ ...memo(id, '新建'), ...data })
        return reply(id)
      }
      default:
        throw Error(path)
    }
  })
}
await trial(
  base,
  async (page, _touch, record, shot) => {
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await button('登录').click()
    await page.getByText('请填写登录名').waitFor()
    await page.getByText('请填写密码').waitFor()
    // 先移开指针，等待登录按钮退出悬停和按压状态。
    await shot('login', page.locator('.login-screen__panel'))
    const login = button('登录')
    await login.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished))
    })
    record.login = await measure(login)

    await page.getByLabel('登录名', { exact: true }).fill('trial')
    await page.getByLabel('密码', { exact: true }).fill('test-password')
    await button('登录').click()
    await page.getByText('首条正文', { exact: true }).first().waitFor()
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), base + '-react.auth'), 'trial')
  },
  '',
  (page) => prepare(page, false),
)
await trial(
  base,
  async (page, touch, record, shot) => {
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const press = (el: Locator) => (touch ? el.tap() : el.click())
    await press(button('重新加载'))
    await page.getByText('首条正文', { exact: true }).first().waitFor()

    await press(button('重试加载更多'))
    await page.getByText('下页正文', { exact: true }).waitFor()
    assert.equal(await page.locator('.note-card').count(), 3)
    await page.evaluate(() => window.scrollTo(0, 0))
    const note = page.locator('.note-card').first()
    const bounds = await measure(note)
    record.note = bounds
    assert.equal(bounds.height, 157.375)
    await shot('note', note)
    const item = (name: string) => page.getByRole('menuitem', { name })
    const more = button('更多')
    const sort = item('排序方式')
    if (process.argv.includes('--release')) {
      // 第二次 Escape 紧接着回焦，不等子菜单的退场动画结束。
      await more.press('Enter')
      await sort.press('ArrowRight')
      await item('最新的排最前').and(page.locator(':focus')).waitFor()
      await page.keyboard.press('Escape')
      await sort.and(page.locator(':focus')).waitFor()
      await page.keyboard.press('Escape')
      await more.and(page.locator(':focus')).waitFor()
      await page.locator('[role=menu]').first().waitFor({ state: 'detached' })
      record.sortFocusRestored = true
    }
    if (touch) await more.tap()
    else await more.press('Enter')
    if (touch) await sort.tap()
    else await sort.press('ArrowRight')
    const sorted = page.waitForRequest(
      (r) => r.url().endsWith('/memo/search') && r.postDataJSON().created_at_sort === 'asc',
    )
    await press(item('最旧的排最前'))
    await sorted
    await item('刷新').waitFor({ state: 'hidden' })
    async function action(name: string) {
      await press(note.getByRole('button', { name: '笔记操作' }))
      await press(item(name))
    }
    await action('编辑')
    const input = page.locator('[contenteditable=true]').first()
    await input.waitFor()
    if (one) {
      const add = button('新增标签')
      await add.waitFor()
      const group = page.getByRole('toolbar', { name: '编辑标签栏' })
      if (!touch) {
        await group.getByRole('button', { name: '随笔' }).press('ArrowRight')
        assert(await add.evaluate((el) => el === document.activeElement))
      }
      record.bar = await measure(group)
    }
    await input.fill('不应写入')
    await press(button('取消编辑'))
    await input.waitFor({ state: 'hidden' })
    assert.equal(await note.getByText('首条正文', { exact: true }).count(), 1)
    await press(button('引用关系').first())
    const detail = page.getByRole('dialog', { name: '笔记详情' })
    await detail.getByText('首条正文', { exact: true }).first().waitFor()
    await detail.getByText('引用原文', { exact: true }).first().waitFor()
    await shot('detail', detail)
    await page.keyboard.press('Escape')
    await detail.waitFor({ state: 'hidden' })
    await action('批注')
    const quote = page.getByRole('dialog', { name: '批注' })
    await quote.locator('[contenteditable=true]').waitFor()
    await press(quote.getByRole('button', { name: '取消编辑' }))
    await quote.waitFor({ state: 'hidden' })
    await action('编辑')
    await input.waitFor()
    async function addTag(tag: string) {
      await press(button('新增标签'))
      const field = page.getByRole('textbox', { name: '新增标签' })
      await field.fill('测试')
      await press(button('清空'))
      assert.equal(await field.inputValue(), '')
      assert(await button('确认').isDisabled())
      await field.fill(tag)
      await shot('picker-' + tag, page.locator('.tag-picker'))
      await field.press('Enter')
      await field.waitFor({ state: 'hidden' })
      await page.locator('.tag-bar__chips').getByText(tag).first().waitFor()
    }
    await addTag('远行')
    const failure = page.getByText('保存失败，草稿已保留，请重试')
    async function save(path: string, text: string, fail: boolean) {
      const submit = button('保存编辑')
      await input.fill(text)
      const send = async () => {
        const sent = page.waitForRequest((r) => r.url().endsWith('/api' + path))
        await press(submit)
        const req = await sent
        const data = req.postDataJSON()
        assert.equal(data.content.root.content[0].content[0].text, text)
        return data
      }
      const data = await send()
      if (fail) {
        await failure.waitFor()
        assert.equal(await input.innerText(), text)
        assert.deepEqual(await send(), data)
      }
      await input.waitFor({ state: 'hidden' })
      await page.getByText(text, { exact: true }).first().waitFor()
      return data
    }
    const update = await save('/memo/1', '保存正文', failures)
    assert.deepEqual(update.tags, ['随笔', '远行'])
    assert.deepEqual(update.refs, ['2'])
    await action('批注')
    await quote.locator('[contenteditable=true]').waitFor()
    const result = await save('/memo', '新批注', false)
    assert.deepEqual(result.refs, ['1'])
    await quote.waitFor({ state: 'hidden' })
    if (one && touch) {
      await page.setViewportSize({ width: 390, height: 800 })
      await action('编辑')
      await page.locator('[data-edit-style="dialog"][data-phase="edit"]').waitFor()
      await press(button('新增标签'))
      const nested = page.getByRole('textbox', { name: '新增标签' })
      await nested.fill('临时')
      await nested.press('Escape')
      await nested.waitFor({ state: 'hidden' })
      assert(await input.isVisible())
      await addTag('出行')
      await press(button('取消编辑'))
      await input.waitFor({ state: 'hidden' })
      await page.setViewportSize({ width: 1050, height: 850 })
    }
    await press(button('新建笔记'))
    await input.waitFor()
    await press(button('取消编辑'))
    await input.waitFor({ state: 'hidden' })
    await button('新建笔记').waitFor()
    await press(button('新建笔记'))
    await input.waitFor()
    await save('/memo', '新建正文', failures)
    await page.locator('[data-client-id]').waitFor({ state: 'detached' })
    assert.equal(await page.getByText('新建正文', { exact: true }).count(), 1)
  },
  'me',
  prepare,
)
