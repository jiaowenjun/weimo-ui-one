import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import { expansionCases } from './tag-scenarios.ts'

export async function checkNavigation(page: Page, app: string) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const trace = async () => JSON.parse(await page.locator('#trace').innerText())
  const visit = async (mode: string) => {
    await page.goto(app + '/?' + mode)
    await button('写作').waitFor()
  }
  for (const mode of ['controlled', 'held'] as const) {
    await visit(mode)
    const { action, expected } = expansionCases[mode]
    const toggle = button(action)
    const row = await toggle.elementHandle()
    await toggle.evaluate((el) => (el as HTMLButtonElement).click())
    if (mode === 'controlled')
      await page.waitForFunction(() => document.querySelector('#trace')?.textContent !== '[]')
    else assert.equal(await toggle.getAttribute('aria-disabled'), 'true')
    assert.deepEqual(
      { events: await trace(), expanded: (await row.getAttribute('aria-expanded')) === 'true' },
      expected,
    )
    assert.equal(await page.getByText('日记', { exact: true }).isVisible(), expected.expanded)
  }
  await visit('confirm')
  await button('展开 写作').click()
  const child = page.locator('[data-tag="写作/日记"]')
  await child.focus()
  await button('折叠').evaluate((el) => (el as HTMLButtonElement).click())
  await child.waitFor({ state: 'hidden' })
  assert(await button('写作').evaluate((el) => el === document.activeElement))
  for (const mode of ['local', 'confirm']) {
    await visit(mode)
    assert.equal(await page.locator('[role=menuitem], [aria-haspopup=menu]').count(), 0)
    await button('写作').press('Enter')
    const first = page.locator('[data-tag="写作/日记"]')
    await first.waitFor()
    assert.equal(await button('写作').getAttribute('aria-current'), 'true')
    assert.deepEqual(await trace(), [
      ['expand', ['写作']],
      ['select', '写作', '写作'],
    ])
    assert.equal((await first.boundingBox())?.height, 40)
    assert.equal(
      ((await first.boundingBox())?.x ?? 0) - ((await button('写作').boundingBox())?.x ?? 0),
      22,
    )
    await page.getByText('0', { exact: true }).click()
    await first.press('Space')
    await button('展开 阅读').click()
    await button('收起 阅读').waitFor()
    assert.equal(await button('收起 写作').getAttribute('aria-disabled'), 'true')
    assert.deepEqual((await trace()).slice(-3), [
      ['select', '写作/日记', '写作/日记'],
      ['select', '写作/日记', '写作/日记'],
      ['expand', ['阅读']],
    ])
    await page.locator('[data-tag="阅读/日记"]').click()
    await first.waitFor({ state: 'hidden' })
    assert.deepEqual((await trace()).at(-1), ['select', '阅读/日记', '阅读/日记'])
    await button('替换').click()
    await page.getByText('暂无标签').waitFor()
    await button('替换').click()
    await page.locator('[data-tag="阅读/日记"][aria-current]').waitFor()
    await button('阅读').click()
    await button('阅读').click()
    await button('展开 阅读').waitFor()
    await page.keyboard.press('Tab')
    assert.equal(
      await page.evaluate(() => document.activeElement?.getAttribute('aria-label')),
      '展开 阅读',
    )
    await page.keyboard.press('Tab')
    assert(await button('未标签 1').evaluate((el) => el === document.activeElement))
  }
}

export async function checkMenu(page: Page, app: string) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const trigger = button('写作 更多操作')
  const menu = page.getByRole('menu')
  const focus = (name: string) =>
    page.waitForFunction((label) => {
      const el = document.activeElement
      return (el?.getAttribute('aria-label') ?? el?.getAttribute('data-tag')) === label
    }, name)
  await page.goto(app + '/?waiting')
  assert(await trigger.isDisabled())
  assert.equal(await button('未标签 更多操作').count(), 0)
  await page.goto(app + '/?custom')
  await trigger.click()
  assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), ['复制路径'])
  assert.equal(await button('阅读 更多操作').count(), 0)
  await menu.getByText('复制路径').click()
  assert.equal(await page.locator('#trace').innerText(), '[["copy","写作"]]')
  await page.goto(app + '/?menu')
  await page.locator('button[aria-label="写作 更多操作"]:enabled').waitFor()
  await trigger.press('Enter')
  const portal = page.locator('#portal [role=menu]')
  await portal.waitFor()
  const color = () => portal.evaluate((el) => getComputedStyle(el).color)
  const light = await color()
  const highlight = () =>
    portal.locator('[data-highlighted]').evaluate((el) => getComputedStyle(el).backgroundColor)
  const blue = await highlight()
  await page.locator('#scope').evaluate((el) => (el.dataset.wmBrand = 'orange'))
  assert.notEqual(await highlight(), blue)
  await page.locator('#scope').evaluate((el) => (el.dataset.wmMode = 'dark'))
  assert.notEqual(await color(), light)
  assert.equal(await color(), await button('写作').evaluate((el) => getComputedStyle(el).color))
  await page.keyboard.press('Escape')
  await focus('写作 更多操作')
  await trigger.press('Enter')
  await menu.getByText('删除').click()
  await focus('阅读')
  assert.equal(await page.locator('#trace').innerText(), '[["delete","写作"]]')
  await button('阅读 更多操作').click()
  await menu.waitFor()
  await button('权限').evaluate((el) => (el as HTMLButtonElement).click())
  await menu.waitFor({ state: 'hidden' })
  await focus('阅读')
  await button('替换').evaluate((el) => (el as HTMLButtonElement).click())
  await focus('笔记')
  assert.equal(await page.locator('#trace').innerText(), '[["delete","写作"]]')
}

export async function checkDownload(page: Page, app: string) {
  const menuFile = /\/tag-actions-[\w-]+\.js$/
  let attempts = 0
  let release!: () => void
  const hold = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(menuFile, async (route) => {
    attempts++
    await hold
    await route.abort()
  })
  const writing = page.getByRole('button', { name: '写作', exact: true })
  await page.goto(app)
  await writing.click()
  assert.equal(attempts, 0)
  const pending = page.waitForRequest(menuFile)
  await page.getByText('权限', { exact: true }).click()
  await pending
  const trigger = page.getByRole('button', { name: '写作 更多操作' })
  assert(await trigger.isDisabled())
  await page.locator('[data-tag="写作/日记"]').click()
  release()
  await page.getByText(/操作菜单加载失败/).waitFor()
  assert.equal(attempts, 1)
  assert.equal(await page.locator('[aria-current]').getAttribute('data-tag'), '写作/日记')
  await page.getByRole('button', { name: '阅读', exact: true }).click()
  assert.equal(await page.locator('[aria-current]').getAttribute('data-tag'), '阅读')
  await page.unroute(menuFile)
  await page.goto(app + '/?menu')
  await trigger.click()
  await page.getByRole('menuitem', { name: '重命名' }).waitFor()
}
