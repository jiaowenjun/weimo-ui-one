import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fixture } from './douban-data.ts'
import { checkMetricColors, measure, trial } from './host.ts'

function mark(id: number) {
  return {
    category: 'movie',
    status: 'collect',
    title: '放映室 ' + id,
    alt_title: '',
    my_rating: 5,
    date: '2026-12-30',
    comment: '第一行，"回声"\n第二行 <em>保留</em>',
    subject_url: 'https://movie.douban.com/subject/' + id + '/',
    subject_id: String(id),
    cover: '',
    comment_id: 'm' + id,
    intro: '导演 · 年份',
  }
}

const retryPage = process.argv.includes('--retry-page')
const manual = process.argv.includes('--manual')
const sync = process.argv.includes('--sync')
const final = process.argv.includes('--final')
await trial(
  'douban',
  async (page, touch, record, shot) => {
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const cards = page.locator('li[data-subject-url]')
    const card = cards.first()
    const stats = page.getByRole('region', { name: '标记统计' })
    const dialog = page.getByRole('dialog')
    await card.waitFor()
    await stats.getByLabel('日期热力图').waitFor()
    record.ready = await page.evaluate(() => performance.now())
    if (sync) {
      if (touch) await page.setViewportSize({ width: 320, height: 740 })
      await page.getByText('同步中 100%', { exact: true }).waitFor()
      const ring = page.locator('svg[data-done]')
      assert.equal(await ring.getAttribute('data-done'), 'false')
      await shot('running', page.getByText('同步中 100%', { exact: true }).locator('..'))
      const done = page.getByText('同步完成，共 21 条', { exact: true })
      await done.waitFor()
      const covered = page.locator('[data-site-yield],.weimo-site-template__island-yield')
      if (touch) await covered.first().waitFor({ state: 'attached' })
      assert.equal(await ring.getAttribute('data-done'), 'true')
      // The legacy notice retains its last text while opacity drops to zero.
      const notice = page.locator('[role=status][data-visible]')
      await page.locator('[role=status][data-visible=false]').waitFor({ state: 'attached' })
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('[role=status][data-visible]')!).opacity === '0',
      )
      assert.equal(await notice.getAttribute('data-visible'), 'false')
      await covered.first().waitFor({ state: 'detached' })
      if (final) await done.waitFor({ state: 'detached' })
      assert.equal(
        await page.evaluate(() => sessionStorage.getItem('weimo-douban:first-sync-task')),
        null,
      )
      return
    }
    assert.equal(await cards.count(), 20)
    assert.equal(await card.getAttribute('data-title'), '放映室 1')
    assert.equal(await card.getAttribute('data-subject-url'), mark(1).subject_url)
    const comment = card.locator('.mark-card__comment')
    assert.equal(await comment.innerText(), mark(1).comment)
    assert.equal(await comment.locator('em').count(), 0)
    await card.getByRole('button', { name: '收起元信息' }).waitFor()
    record.card = await measure(card)
    record.stats = await measure(stats)
    const grid = stats.getByLabel('日期热力图')
    record.grid = await measure(grid)
    if (process.argv.includes('--preview7') || process.argv.includes('--release')) {
      record.metrics = await checkMetricColors(stats.getByText('影视', { exact: true }), grid, touch)
      record.toggle = await measure(card.getByRole('button', { name: '收起元信息' }))
    }
    if (final || process.argv.includes('--heatmap')) {
      assert.equal(await grid.locator('[data-date]').count(), 91)
      assert.equal(await grid.locator('[data-count="3"]').count(), 1)
    }
    if (final || process.argv.includes('--stats')) {
      for (const n of [21, 8, 5]) await stats.getByText(String(n), { exact: true }).first().waitFor()
    }
    await shot('list', page.locator('body'))
    // 记录首帧的实际动画参数。截图会快进动画，不能仅依赖最终帧。
    await page.evaluate(() => {
      const observer = new MutationObserver(() => {
        const title = document.querySelector('body > .mark-card__title-row')
        const timing = title?.getAnimations()[0]?.effect?.getTiming()
        if (!timing) return
        performance.mark('title-flight', { detail: [timing.duration, timing.easing] })
        observer.disconnect()
      })
      observer.observe(document.body, { childList: true })
    })
    await card.getByRole('button', { name: '收起元信息' }).click()
    await card.locator('[aria-expanded="false"]').waitFor()
    await page.waitForFunction(() => performance.getEntriesByName('title-flight').length > 0)
    record.titleFlight = await page.evaluate(
      () => (performance.getEntriesByName('title-flight')[0] as PerformanceMark).detail,
    )
    assert.deepEqual(record.titleFlight, [280, 'ease-in-out'])
    await page.locator('body > .mark-card__title-row').waitFor({ state: 'detached' })
    await card.locator('.mark-card__title-row--solo').waitFor()
    await shot('fold', card)
    await button('打开设置').press('Enter')
    const toggle = (name: string) => dialog.getByRole('switch', { name, exact: true })
    const cache = toggle('使用中心详情缓存')
    await cache.waitFor()
    await shot('settings', dialog)
    await toggle('条目详细信息').press('Space')
    await toggle('折叠时标题对齐').press('Space')
    await cache.press('Space')
    await dialog.getByRole('alert').waitFor()
    await cache.press('Space')
    await dialog.getByRole('alert').waitFor({ state: 'hidden' })
    await dialog.getByText('开启', { exact: true }).waitFor()
    assert(await cache.isChecked())
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.getItem('weimo-douban:settings')!)),
      { defaultMetaExpanded: false, collapsedTitleAlign: 'center' },
    )
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await button('打开设置').and(page.locator(':focus')).waitFor()
    assert.equal(await cards.nth(1).getAttribute('data-expanded'), 'false')
    await card.getByRole('button', { name: '展开元信息' }).click()
    await button('导出标记 CSV').press('Enter')
    await dialog.getByText('导出失败').waitFor()
    await button('知道了').click()
    await dialog.waitFor({ state: 'hidden' })
    const downloading = page.waitForEvent('download')
    await button('导出标记 CSV').press('Enter')
    const file = await downloading
    assert.match(file.suggestedFilename(), /^douban-marks-trial-.*\.csv$/)
    const csv = readFileSync(await file.path(), 'utf8')
    assert(csv.startsWith('\ufeff'))
    assert(csv.includes('""回声""'))
    assert(csv.includes('放映室 21'))
    const load = button('加载更多（20/21）')
    const replies: number[] = []
    page.on('response', (response) => {
      const url = new URL(response.url())
      if (url.pathname.endsWith('/marks') && url.searchParams.get('page') === '2')
        replies.push(response.status())
    })
    if (manual) await load.click()
    else await load.scrollIntoViewIfNeeded()
    if (retryPage) {
      await page.locator('.marks-page__more-error').waitFor()
      assert.equal(await cards.count(), 20)
      assert.equal(await page.locator('.marks-page__sentinel').count(), 0)
      await page.locator('.marks-page__more').getByRole('button', { name: '重试' }).click()
    }
    await page.getByText('已加载全部标记（21）').waitFor()
    assert.deepEqual(replies, retryPage ? [500, 200] : [200])
    assert.equal(await cards.count(), 21)
    assert.equal(await card.getAttribute('data-expanded'), 'true')
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    if (final) {
      await page.setViewportSize({ width: 699, height: 800 })
      await button('打开侧边栏').click()
      const drawer = page.getByRole('dialog', { name: '侧边栏' })
      await drawer.getByRole('button', { name: '打开设置' }).press('Enter')
      const nested = page.getByRole('dialog', { name: '设置' })
      const details = nested.getByRole('switch', { name: '条目详细信息' })
      await details.waitFor()
      await shot('inside-drawer', page.locator('body'))
      if (touch) await details.tap()
      else await details.click()
      assert(await details.isChecked())
      await page.keyboard.press('Escape')
      await nested.waitFor({ state: 'hidden' })
      await drawer.getByRole('button', { name: '打开设置' }).and(page.locator(':focus')).waitFor()
      await drawer.getByRole('button', { name: /豆瓣 ID：trial/ }).press('Enter')
      const account = page.getByRole('dialog', { name: '已登记豆瓣 ID' })
      await account.getByRole('textbox').click()
      await page.keyboard.press('Escape')
      await account.waitFor({ state: 'hidden' })
      await drawer
        .getByRole('button', { name: /豆瓣 ID：trial/ })
        .and(page.locator(':focus'))
        .waitFor()
      await page.keyboard.press('Escape')
      await button('打开侧边栏').and(page.locator(':focus')).waitFor()
      await page.setViewportSize({ width: 320, height: 730 })
      await button('导出标记 CSV').waitFor()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
      await shot('narrow', page.locator('body'))
      await page.setViewportSize({ width: 700, height: 800 })
      await button('打开设置').waitFor()
      assert.equal(await cards.count(), 21)
      await button('豆瓣 ID：trial，点击管理').press('Enter')
      await button('清除 ID').click()
      assert.equal(await page.evaluate(() => localStorage.getItem('weimo-douban:uid')), null)
      await page.getByRole('textbox').waitFor()
      await button('返回主页').click()
      await button('体验网页版').waitFor()
    }
  },
  '',
  async (page) => {
    if (manual)
      await page.addInitScript(() => {
        Object.defineProperty(window, 'IntersectionObserver', { value: undefined })
      })
    await page.addInitScript((withTask) => {
      localStorage.setItem('weimo-douban:uid', 'trial')
      if (withTask)
        sessionStorage.setItem(
          'weimo-douban:first-sync-task',
          JSON.stringify({ uid: 'trial', taskId: 'sample' }),
        )
      history.replaceState(null, '', '#/all')
    }, sync)
    let failedPage = false
    let exported = 0,
      patched = 0,
      polled = 0
    await page.route('**/api/v1/**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      const name = url.pathname.split('/').at(-1)
      if (name === 'sample')
        return route.fulfill({
          json: {
            user: 'trial',
            task_id: 'sample',
            status: ++polled === 1 ? 'running' : 'completed',
            percent: 100,
            items_count: 21,
          },
        })
      if (name === 'subject-cache') {
        const patch = request.method() === 'PATCH'
        if (patch) {
          assert.deepEqual(request.postDataJSON(), { enabled: true })
          if (++patched === 1) return route.fulfill({ status: 503 })
        }
        return route.fulfill({ json: { available: true, enabled: patch } })
      }
      if (name === 'stats') {
        const date = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'))
        return route.fulfill({
          json: {
            ...fixture(url),
            totals: { movie: 21, book: 8, music: 5 },
            daily_counts: [{ date, count: 3 }],
          },
        })
      }
      if (name === 'marks') {
        const size = Number(url.searchParams.get('page_size'))
        if (size === 200 && ++exported === 1) return route.fulfill({ status: 500 })
        const current = Number(url.searchParams.get('page'))
        if (retryPage && current === 2 && !failedPage) {
          failedPage = true
          return route.fulfill({ status: 500 })
        }
        const offset = (current - 1) * size
        return route.fulfill({
          json: {
            ...fixture(url),
            page: current,
            page_size: size,
            total: 21,
            items: Array.from({ length: Math.min(size, 21 - offset) }, (_, i) => mark(offset + i + 1)),
          },
        })
      }
      return route.fulfill({ json: fixture(url) })
    })
  },
)
