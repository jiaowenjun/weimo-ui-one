import assert from 'node:assert/strict'
import { measure, trial } from './host.ts'

function fixture(url: URL) {
  const category = url.searchParams.get('category')
  const common = { user: 'trial', category, status: 'collect' }
  switch (url.pathname.split('/').at(-1)) {
    case 'profile':
      return { uid: 'trial', username: '试接用户', avatar: '' }
    case 'cache-version':
      return { movie: '1', book: '1', music: '1', all: '1', stats: '1', profile: '1' }
    case 'stats':
      return { ...common, totals: { movie: 2, book: 2, music: 2 }, daily_counts: [] }
    case 'marks':
      return {
        ...common,
        total: 0,
        page: 1,
        page_size: 20,
        items: [],
        fresh: true,
        cached_at: '2026-12-31T00:00:00Z',
      }
    case 'subject-dims':
      return {
        ...common,
        total: 2,
        items: [1, 2].map((id) => ({
          id: String(id),
          date: '2026-12-30',
          my_rating: 5,
          dims: {
            genres: [category === 'movie' ? '剧情' : '流行'],
            countries: ['中国'],
            press: ['文艺'],
            year: 2021,
          },
        })),
      }
    default:
      throw Error(url.pathname)
  }
}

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
  await activate('体验网页版')
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  const trigger = page.locator('.site-sidebar').getByRole('button', { name: '输入豆瓣 ID' })
  await trigger.press('Enter')
  await dialog.waitFor()
  assert(await dialog.getByRole('button', { name: '验证 ID' }).isDisabled())
  await shot('login', dialog)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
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
  if (one) {
    assert.equal(
      await selected.locator('button[data-tag]').getAttribute('data-tag'),
      'movie/country/中国/genre/剧情',
    )
    assert.equal(
      await page.getByRole('button', { name: '收起 中国' }).getAttribute('aria-disabled'),
      'true',
    )
  }
  await shot('facet', page.locator('.site-sidebar'))
  const row = await measure(selected)
  record.row = row
  assert.equal(row.boxShadow, 'none')
  assert.equal(row.borderRadius, '8px')
  assert.equal(row.height, one && touch ? 44 : 40)
  const background = one
    ? row.backgroundColor
    : await selected.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
  assert.equal(background, touch ? 'rgb(38, 38, 38)' : 'rgb(241, 240, 238)')
  assert.equal(await facet.locator('[aria-haspopup=menu]').count(), 0)
  await Promise.all([list('movie', null), select('剧情')])
  await page.waitForURL('**/#/movie')
  await Promise.all([list('book', null), select('图书')])
  await page.waitForURL('**/#/book')
  assert.equal(
    (
      await page.evaluate(() =>
        performance.getEntriesByType('resource').filter((r) => r.name.includes('tag-actions')),
      )
    ).length,
    0,
  )
})
