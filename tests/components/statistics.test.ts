import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { weeks } from '../../registry/weimo/_internal/heatmap.ts'
import { serve } from '../browser.ts'

test('热力图 · 闰日、跨年、重复与缺失记录，选中和今天相互独立', () => {
  const data = [-1, 1, 2, 3, 4, 5, 6, Infinity, NaN].map((count, i) => ({
    date: '2024-02-0' + (i + 1),
    count,
  }))
  const result = weeks(
    [...data, { date: '2024-02-29', count: 6 }, { date: '2024-02-29', count: 2 }],
    '2024-03-01',
    '2024-02-29',
  )
  const days = result.flatMap((col) => col.cells)
  assert.equal(days.length, 91)
  assert.equal(days[0]?.date, '2023-12-04')
  assert.equal(days.at(-1)?.date, '2024-03-03')
  assert.deepEqual(result.map((col) => col.month).filter(Boolean), ['1月', '2月', '3月'])
  assert.equal(result.at(-1)?.month, '3月')
  assert.deepEqual(
    days.filter((day) => day.isActive),
    [{ date: '2024-02-29', count: 2, level: 2, isToday: false, isActive: true }],
  )
  assert.deepEqual(
    days.filter((day) => day.date.startsWith('2024-02-0')).map((d) => d.level),
    [0, 1, 2, 2, 3, 3, 4, 0, 0],
  )
  assert.equal(days.filter((day) => day.isToday).length, 1)
  assert(days.every((day) => Number.isFinite(day.count) && day.count >= 0))
})

for (const engine of [chromium, webkit]) {
  test('日期热力图 · 末列、跨夏令时、午夜换周和空记录 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      timezoneId: 'America/Los_Angeles',
      viewport: { width: 1080, height: 800 },
    })
    page.setDefaultTimeout(6500)
    await page.clock.install({ time: new Date('2024-03-11T06:58:00Z') })
    await page.goto((await serve(t, process.cwd())) + '/components/heatmap/')
    const grid = page.getByRole('group', { name: '日期热力图' })
    const cells = grid.getByRole('button')
    const current = grid.locator('[aria-current=date]')
    await current.waitFor()
    assert.equal(await current.getAttribute('data-date'), '2024-03-10')
    assert.equal(await cells.first().getAttribute('data-date'), '2023-12-11')
    assert.equal(await current.getAttribute('data-count'), '2')
    const leap = grid.locator('[data-date="2024-02-29"]')
    await leap.press('Enter')
    assert.equal(await leap.getAttribute('aria-pressed'), 'true')
    assert.deepEqual(
      await leap.evaluate((el) => {
        const style = getComputedStyle(el)
        return [style.width, style.height, style.borderRadius, style.transitionDuration]
      }),
      ['15px', '15px', '4px', '0.16s, 0.16s'],
    )
    await page.clock.pauseAt(new Date('2024-03-11T06:59:59Z'))
    await page.clock.fastForward(1500)
    await grid.locator('[data-date="2024-03-11"][aria-current=date]').waitFor()
    assert.equal(await cells.first().getAttribute('data-date'), '2023-12-18')
    assert.equal(await cells.last().getAttribute('data-date'), '2024-03-17')
    assert.equal(await leap.getAttribute('aria-pressed'), 'true')
    assert.equal(await current.getAttribute('data-count'), '0')
    await page.clock.resume()
    await page.setViewportSize({ width: 320, height: 740 })
    assert(await grid.evaluate((el) => el.scrollWidth <= el.clientWidth))
  })
}

for (const engine of [chromium, webkit]) {
  test('统计组 · 三项排版、单位切换与连续刷新 · ' + engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1070, height: 810 } })
    page.setDefaultTimeout(6500)
    await page.goto((await serve(t, process.cwd())) + '/components/stats/')
    const stats = page.getByRole('group', { name: '笔记统计' })
    await stats.waitFor()
    assert.equal(await stats.textContent(), '128笔记1.2万字36天')
    assert.deepEqual(
      await stats.evaluate((el) => {
        const style = getComputedStyle(el)
        const value = el.querySelector('div > span')!
        const label = value.nextElementSibling!
        return [
          style.width,
          style.gap,
          style.marginBottom,
          getComputedStyle(value).fontSize,
          getComputedStyle(label).fontSize,
          getComputedStyle(label).marginTop,
        ]
      }),
      ['243px', '16px', '12px', '28px', '13px', '8px'],
    )
    const update = page.getByRole('button', { name: '模拟数据刷新' })
    await page.evaluate(() => {
      Math.random = () => 0
    })
    await update.click()
    await stats.getByText('字', { exact: true }).waitFor()
    await page.evaluate(() => {
      Math.random = () => 0.1
    })
    await update.click()
    await stats.getByText('千字', { exact: true }).waitFor()
    await stats.getByText('6.5', { exact: true }).waitFor()
    await stats.getByText('80', { exact: true }).waitFor()
    assert.equal(await stats.textContent(), '80笔记6.5千字25天')
    await page.setViewportSize({ width: 320, height: 740 })
    assert(await stats.evaluate((el) => el.scrollWidth === el.clientWidth))
  })
}
