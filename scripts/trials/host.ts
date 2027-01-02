import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium, webkit, type Page, type Locator } from 'playwright'
import { preview } from 'vite'

export async function trial(
  app: 'douban' | 'biji' | 'biji-wdf' | 'home',
  scenario: (
    page: Page,
    touch: boolean,
    record: Record<string, unknown>,
    shot: (name: string, area: Locator) => Promise<void>,
  ) => Promise<void>,
  path = '',
  setup?: (page: Page) => Promise<void>,
) {
  const [dist, output] = process.argv.slice(2)
  assert(dist && output, '请传入生产目录与独立记录目录')
  mkdirSync(output, { recursive: true })
  const base = app === 'home' ? '/' : '/' + app + '/'
  const server = await preview({
    root: resolve(dist),
    base,
    build: { outDir: resolve(dist) },
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0 },
  })
  const address = server.httpServer.address()
  assert(address && typeof address === 'object')
  const origin = 'http://127.0.0.1:' + address.port
  try {
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch()
      try {
        for (const touch of [false, true]) {
          const id = engine.name() + (touch ? '-touch' : '-desktop')
          const prefix = join(output, path ? path + '-' + id : id)
          const page = await browser.newPage({
            viewport: { width: 1050, height: 850 },
            hasTouch: touch,
            colorScheme: touch ? 'dark' : 'light',
            userAgent: touch ? 'Windows NT 10.0' : 'Macintosh',
            serviceWorkers: 'block',
          })
          page.setDefaultTimeout(7000)
          const errors: string[] = []
          const requests: string[] = []
          const record: Record<string, unknown> = { version: browser.version() }
          page.on('pageerror', (e) => errors.push(e.message))
          page.on('request', (r) => requests.push(r.url().replace(origin, '')))
          await page.route('**/*', (route) => {
            const url = new URL(route.request().url())
            if (
              url.origin === origin &&
              url.pathname.startsWith(base) &&
              !url.pathname.includes('/api/')
            )
              return route.continue()
            errors.push(url.pathname)
            return route.abort()
          })
          try {
            await setup?.(page)
            await page.goto(origin + base + path)
            await scenario(page, touch, record, async (name, area) => {
              await page.mouse.move(980, 700)
              await area.screenshot({ path: prefix + '-' + name + '.png', animations: 'disabled' })
            })
            assert.deepEqual(errors, [])
            for (const ext of ['js', 'css']) {
              const files = requests.filter((p) => p.endsWith('.' + ext))
              record[ext] = {
                requests: files.length,
                gzip: files.reduce(
                  (n, p) =>
                    n + gzipSync(readFileSync(join(dist, p.slice(base.length))), { level: 9 }).length,
                  0,
                ),
              }
            }
            console.log(id, record)
            writeFileSync(prefix + '.json', JSON.stringify({ ...record, requests }, null, 2))
          } catch (e) {
            console.error(
              id,
              record,
              errors,
              requests,
              await page
                .locator('body')
                .innerText()
                .then((t) => t.slice(0, 450)),
            )
            await page.screenshot({ path: prefix + '-error.png' })
            throw e
          } finally {
            await page.close()
          }
        }
      } finally {
        await browser.close()
      }
    }
  } finally {
    await server.close()
  }
}

export function measure(node: Locator) {
  return node.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    const { backgroundColor, boxShadow, borderRadius, gap, fontSize, color } = getComputedStyle(el)
    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      backgroundColor,
      boxShadow,
      borderRadius,
      gap,
      fontSize,
      color,
    }
  })
}

// Only compare the two known palettes when replaying the preview.7 upgrade.
export async function checkMetricColors(label: Locator, grid: Locator, dark: boolean) {
  const month = grid.locator('span[aria-hidden="false"]').first()
  const colors = [(await measure(label)).color, (await measure(month)).color]
  const level = process.argv.includes('--release') ? (dark ? 150 : 112) : dark ? 89 : 189
  const expected = `rgb(${level}, ${level}, ${level})`
  assert.deepEqual(colors, [expected, expected], '统计标签或热力图月份颜色变化')
  return colors
}
