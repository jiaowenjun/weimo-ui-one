import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openBrowser, serve } from './browser.ts'
import { readRegistry } from '../scripts/registry.ts'

test('文档站与正式清单一致，主题和示例可操作', async (t) => {
  const origin = await serve(t, process.cwd())
  const manifest = readRegistry(process.cwd())
  const index = await fetch(origin + '/r/registry.json')
  assert.equal(index.status, 200)
  assert.deepEqual(await index.json(), manifest)
  for (const name of ['row', 'delivery-probe', 'retired', 'theme', 'missing']) {
    assert.equal((await fetch(origin + '/r/' + name + '.json')).status, 404, name)
  }

  const browser = await openBrowser(t)
  const page = await browser.newPage({ colorScheme: 'light' })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url())
  })
  page.setDefaultTimeout(4500)
  await page.goto(origin)
  await page.getByRole('heading', { level: 1 }).waitFor()
  assert.deepEqual(
    await page.locator('#components code').allTextContents(),
    manifest.items.map((item) => 'npx shadcn add @' + manifest.name + '/' + item.name),
  )
  if (!manifest.items.length) await page.getByText('暂无已发布组件').waitFor()
  assert.doesNotMatch(await page.locator('body').innerText(), /delivery-probe|retired/)
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }

  const code = page.locator('#guide code')
  assert.equal(JSON.parse(await code.innerText()).compilerOptions.paths['@/*'][0], './src/*')
  await page.getByRole('button', { name: /选择组件目录/ }).click()
  assert.equal(JSON.parse(await code.innerText()).aliases.components, '@/components')
  await page.getByRole('button', { name: /预览品牌主题/ }).click()
  assert.match(await code.innerText(), /data-wm-brand/)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await page.getByRole('button', { name: '复制代码' }).click()
  await page.getByText('已复制').waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await code.innerText())

  const swatch = () => page.locator('.coast circle').evaluate((el) => getComputedStyle(el).fill)
  const orange = await swatch()
  await page.getByRole('button', { name: '蓝色', exact: true }).click()
  assert.notEqual(await swatch(), orange)
  await page.getByRole('button', { name: '深色' }).click()
  await page.getByRole('link', { name: '体验主题' }).click()
  await page.locator('#palette button').first().waitFor()
  assert.equal(await page.locator('html').getAttribute('data-wm-brand'), 'blue')
  assert.equal(await page.locator('html').getAttribute('data-wm-mode'), 'dark')
  await page.locator('[data-brand="orange-blue"]').click()
  assert.equal(await page.locator('#brand').inputValue(), '#ff7926')
  await page.locator('.wordmark').click()
  await page.getByRole('heading', { level: 1 }).waitFor()
  assert.deepEqual(errors, [])
})
