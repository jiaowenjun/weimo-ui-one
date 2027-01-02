import assert from 'node:assert/strict'
import { fixture } from './douban-data.ts'
import { measure, trial } from './host.ts'

await trial('douban', async (page, touch, record, shot) => {
  await page.route('**/api/v1/users/trial/**', (r) =>
    r.fulfill({ json: fixture(new URL(r.request().url())) }),
  )
  const activate = async (name: string) => {
    const el = page.getByRole('button', { name, exact: true })
    if (touch) await el.tap()
    else await el.press('Enter')
  }
  const link = page.getByRole('link', { name: touch ? 'Windows 客户端' : 'Mac 客户端' })
  await link.waitFor()
  const one = (await page.locator('.welcome-page__cta [data-wm-ui]').count()) > 0
  const oneTree = one || process.argv.includes('--tree-only')
  const href = await link.getAttribute('href')
  assert.equal(
    href,
    'https://gitee.com/jiaowenjun/weimo-douban/releases/download/v0.5.5/weimo-douban_0.5.5_' +
      (touch ? 'x64-setup.exe' : 'aarch64.dmg'),
  )
  await link.focus()
  assert(await link.evaluate((el) => document.activeElement === el))
  const cta = page.getByRole('button', { name: '体验网页版' })
  assert.equal(one, process.argv.includes('--one'))
  record.ready = await page.evaluate(() => performance.now())
  assert.equal((await measure(link)).height, one && touch ? 44 : 34)
  record.link = await measure(link)
  record.button = await measure(cta)
  assert.equal((await measure(link)).gap, '6px')
  assert.equal((await measure(cta)).gap, '6px')
  await shot('welcome', page.locator('.welcome-page__cta'))
  if (process.argv.includes('--welcome')) {
    const preview = page.locator('.welcome-page__shot img')
    await preview.evaluate((img) => (img as HTMLImageElement).decode())
    const current = await preview.getAttribute('src')
    assert.match(current!, touch ? /marks-overview-dark/ : /marks-overview-light/)
    record.preview = await measure(preview)
    await shot('hero', page.locator('body'))
    await page.setViewportSize({ width: 320, height: 730 })
    await page.emulateMedia({ colorScheme: touch ? 'light' : 'dark' })
    await page.waitForFunction(
      (src) => document.querySelector('.welcome-page__shot img')?.getAttribute('src') !== src,
      current,
    )
    await preview.evaluate((img) => (img as HTMLImageElement).decode())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    await shot('hero-narrow', page.locator('body'))
    await page.emulateMedia({ colorScheme: touch ? 'dark' : 'light' })
    await page.setViewportSize({ width: 1050, height: 850 })
  }
  await activate('体验网页版')
  const dialog = page.getByRole('dialog')
  async function resizeDialog() {
    await page.setViewportSize({ width: 390, height: 730 })
    await shot('mobile-login', dialog)
    const small = await measure(dialog)
    assert.equal(small.width, 366)
    assert(Math.abs(small.y + small.height / 2 - 365) < 1)
    await page.setViewportSize({ width: 1050, height: 850 })
  }
  await dialog.waitFor()
  if (process.argv.includes('--dialog')) await resizeDialog()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  const trigger = page.locator('.site-sidebar').getByRole('button', { name: '输入豆瓣 ID' })
  await trigger.press('Enter')
  await dialog.waitFor()
  assert(await dialog.getByRole('button', { name: '验证 ID' }).isDisabled())
  await shot('login', dialog)
  record.dialog = await measure(dialog)
  if (process.argv.includes('--dialog')) {
    const box = await measure(dialog)
    assert.equal(box.width, 560)
    assert(Math.abs(box.height - (touch ? 196.5 : 186.5)) <= 1)
    await dialog.getByRole('textbox').and(page.locator(':focus')).waitFor()
    if (process.argv.includes('--resize')) await resizeDialog()
  }
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await trigger.and(page.locator(':focus')).waitFor()
  record.esc = await trigger.evaluate((el) => document.activeElement === el)
  assert.equal(record.esc, true)
  await trigger.press('Enter')
  await dialog.getByRole('textbox').fill('trial')
  await activate('验证 ID')
  await activate('开始备份')
  await dialog.waitFor({ state: 'hidden' })
  const facet = page.locator('.site-sidebar__facet')
  const select = async (name: string) => {
    const el = facet.getByRole('button', { name: new RegExp('^' + name) })
    if (touch) await el.tap()
    else await el.press('Space')
  }
  const list = (category: string, ids: string | null) =>
    page.waitForResponse((response) => {
      const url = new URL(response.url())
      return (
        url.pathname.endsWith('/marks') &&
        url.searchParams.get('category') === category &&
        url.searchParams.get('ids') === ids
      )
    })
  await activate('展开 影视')
  assert.equal(new URL(page.url()).hash, '#/all')
  await activate('展开 中国')
  await Promise.all([list('movie', '1,2'), select('剧情')])
  await page.waitForURL(
    (url) => decodeURIComponent(url.hash) === '#/movie?facet=country=中国;genre=剧情',
  )
  const selected = facet.locator(
    '.tag-tree__row[data-selected] .tag-tree__row-body, [data-selected]:has(>button[data-tag])',
  )
  if (oneTree) {
    assert.equal(
      await selected.locator('button[data-tag]').getAttribute('data-tag'),
      'movie/country/中国/genre/剧情',
    )
    assert.equal(
      await page.getByRole('button', { name: '收起 中国' }).getAttribute('aria-disabled'),
      'true',
    )
  }
  // Compare the settled background and row geometry, not an intermediate touch frame.
  await facet.evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished))
  })
  await shot('facet', page.locator('.site-sidebar'))
  const row = await measure(selected)
  record.row = row
  assert.equal(row.boxShadow, 'none')
  assert.equal(row.borderRadius, '8px')
  if (oneTree) assert.equal(await selected.evaluate((el) => getComputedStyle(el).borderLeftWidth), '0px')
  assert.equal(row.height, oneTree && touch ? 44 : 40)
  const background = oneTree
    ? row.backgroundColor
    : await selected.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
  assert.equal(background, touch ? 'rgb(38, 38, 38)' : 'rgb(241, 240, 238)')
  assert.equal(await facet.locator('[aria-haspopup=menu]').count(), 0)
  await Promise.all([list('movie', null), select('剧情')])
  await page.waitForURL('**/#/movie')
  await Promise.all([list('book', null), select('图书')])
  await page.waitForURL('**/#/book')
  if (process.argv.includes('--rating')) {
    const nav = page.locator('.site-sidebar__nav')
    const stars = nav.getByRole('button', { name: /^五星力荐/ })
    if (!(await stars.isVisible())) await activate('展开 全部标记')
    await stars.waitFor()
    assert.equal(await nav.getByText(/^一星/).count(), 0)
    const rate = () => (touch ? stars.tap() : stars.press('Space'))
    await Promise.all([
      page.waitForResponse((response) => {
        const url = new URL(response.url())
        return (
          url.pathname.endsWith('/marks') &&
          url.searchParams.get('category') === 'all' &&
          url.searchParams.get('rating') === '5'
        )
      }),
      rate(),
    ])
    await page.waitForURL('**/#/all?rating=5')
    await rate()
    await page.waitForURL('**/#/all')
  }
  assert.equal(
    (
      await page.evaluate(() =>
        performance.getEntriesByType('resource').filter((r) => r.name.includes('tag-actions')),
      )
    ).length,
    0,
  )
  if (process.argv.includes('--breadcrumb')) {
    await page.evaluate(() => {
      location.hash = '/movie?facet=country=中国;genre=剧情'
    })
    const path = page.getByRole('navigation', { name: '分面路径' })
    await path.getByText('剧情').waitFor()
    await shot('path', path)
    await path.getByRole('button', { name: '中国' }).press('Enter')
    await page.waitForURL((url) => decodeURIComponent(url.hash) === '#/movie?facet=country=中国')
    await path.getByRole('button', { name: '影视' }).press('Enter')
    await page.waitForURL('**/#/movie')
    await path.locator('[aria-current="page"]').filter({ hasText: '影视' }).waitFor()
    assert.equal(await path.getByRole('button').count(), 0)
  }
})
