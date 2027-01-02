import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Locator } from 'playwright'
import { trial } from './host.ts'

const [, output, baseline] = process.argv.slice(2)
const github = 'https://github.com/jiaowenjun/weimo-home'
const urls = ['https://weimo.ink/douban', 'https://weimo.ink/kxzd-dataset']
const labels = ['切换到浅色主题', '切换到深色主题', '切换到跟随系统主题']

// Composite the foreground over the first opaque background in the page.
async function contrast(element: Locator) {
  return element.evaluate((el) => {
    const rgb = (color: string) => {
      if (!/^rgba?\(/.test(color)) throw Error('无法解析颜色 ' + color)
      return color.match(/[\d.]+/g)!.map(Number)
    }
    let layer: Element | null = el
    while (layer && getComputedStyle(layer).backgroundColor === 'rgba(0, 0, 0, 0)') {
      layer = layer.parentElement
    }
    if (!layer) throw Error('找不到实际底色')
    const bg = rgb(getComputedStyle(layer).backgroundColor)
    if (bg[3] !== undefined && bg[3] !== 1) throw Error('底色必须不透明')
    const fg = rgb(getComputedStyle(el).color)
    const alpha = fg[3] ?? 1
    function luminance(values: number[]) {
      return [0.2126, 0.7152, 0.0722].reduce((total, w, i) => {
        const v = values[i]! / 255
        return total + w * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      }, 0)
    }
    const a = luminance(fg.map((v, i) => v * alpha + bg[i]! * (1 - alpha)))
    const b = luminance(bg)
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  })
}

await trial('home', async (page, touch, record, shot) => {
  const engine = page.context().browser()!.browserType().name()
  const nav = page.getByRole('navigation', { name: '维摩客应用' })
  const links = nav.getByRole('link')
  const repo = page.getByRole('link', { name: '在新标签页打开 weimo-home 的 GitHub 仓库' })
  const toggle = page.getByRole('button')
  const footer = page.locator('footer')
  await nav.waitFor()
  assert.equal(await page.title(), '维摩客')
  assert.equal(await page.locator('h1').innerText(), '宽大，雅静，尊严')
  assert.equal(await page.locator('p').innerText(), '维摩客，让 App 不再感官过载。')
  assert.equal(await page.locator('.home-brand').innerText(), '维摩客')
  assert.deepEqual(await nav.locator('strong').allTextContents(), ['微墨·豆瓣', '康熙字典版面数据集'])
  assert.equal(await repo.getAttribute('href'), github)
  assert.equal(await repo.getAttribute('target'), '_blank')
  assert.equal(await repo.getAttribute('rel'), 'noopener noreferrer')
  assert.equal(await repo.evaluate((el) => el.tagName), 'A')
  assert.deepEqual(
    await links.evaluateAll((items) => items.map((el) => (el as HTMLAnchorElement).href)),
    urls,
  )
  const layout: number[][][] = []
  const widths = touch ? [700, 699, 375, 320] : [1200, 761, 760, 1050]
  for (const width of widths) {
    await page.setViewportSize({ width, height: touch ? 640 : 800 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.equal(await nav.locator('code').first().isVisible(), width > 760)
    layout.push(
      await page.locator('.home-brand, a, button, h1, p, footer, strong').evaluateAll((items) =>
        items.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect()
          return [x, y, width, height].map((v) => Math.round(v * 10) / 10)
        }),
      ),
    )
  }
  record.layout = layout
  for (const control of [repo, toggle]) {
    const box = await control.boundingBox()
    assert(box && box.width === 44 && box.height === 44)
  }
  // WebKit on macOS uses Option + Tab to include native links in keyboard navigation.
  const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab'
  for (const control of [repo, toggle, links.first(), links.last()]) {
    await page.keyboard.press(tab)
    assert(
      await control.evaluate(
        (el) => el === document.activeElement && getComputedStyle(el).outlineStyle !== 'none',
      ),
    )
  }
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  const palette: Record<string, number> = {}
  const checkTheme = async (dark: boolean) => {
    await page.waitForFunction((d) => document.documentElement.classList.contains('dark') === d, dark)
    const icon = await nav
      .locator('.application-link__icon')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundImage)
    assert.notEqual(icon, 'none')
    await page.mouse.move(1, 1)
    await page.waitForTimeout(250)
    const name = dark ? 'dark' : 'light'
    await shot(name, page.locator('#root'))
    palette[name + 'Footer'] = await contrast(footer)
    palette[name + 'Title'] = await contrast(nav.locator('strong').first())
    palette[name + 'GitHub'] = await contrast(repo)
    if (!touch) {
      const code = nav.locator('code').first()
      palette[name + 'URL'] = await contrast(code)
      await links.first().hover()
      await page.waitForTimeout(220)
      palette[name + 'Hover'] = await contrast(code)
      assert.equal(
        await nav
          .locator('.application-link__arrow')
          .first()
          .evaluate((el) => getComputedStyle(el).transform),
        'matrix(1, 0, 0, 1, 2, -2)',
      )
    }
    return icon
  }
  const firstIcon = await checkTheme(touch)
  await page.emulateMedia({ colorScheme: touch ? 'light' : 'dark' })
  assert.notEqual(await checkTheme(!touch), firstIcon)
  record.contrast = palette
  if (baseline) {
    for (const [key, value] of Object.entries(palette))
      assert(value >= (key.endsWith('GitHub') ? 3 : 4.5), key + ' ' + value)
  }
  for (const [i, label] of labels.entries()) {
    assert.equal(await toggle.getAttribute('aria-label'), label)
    if (touch) await toggle.tap()
    else await toggle.press('Enter')
    const dark = i === 1 || (i === 2 && !touch)
    await page.waitForFunction((d) => document.documentElement.classList.contains('dark') === d, dark)
  }
  assert.equal(await toggle.getAttribute('aria-label'), labels[0])
  await page.mouse.move(1, 1)
  if (!touch) {
    await repo.hover()
    await page.waitForFunction(() => {
      const link = document.querySelector('a[target="_blank"]')!
      return getComputedStyle(link, '::after').opacity === '1'
    })
    assert.equal(await repo.evaluate((el) => getComputedStyle(el).backdropFilter), 'blur(14px)')
    await page.mouse.down()
    await page.waitForTimeout(210)
    assert.equal(
      await repo.evaluate((el) => getComputedStyle(el).transform),
      'matrix(1.05, 0, 0, 1.05, 0, 0)',
    )
    await page.mouse.move(1, 1)
    await page.mouse.up()
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await links.first().evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
  const durations = await repo.evaluate((el) => getComputedStyle(el).transitionDuration)
  assert(
    durations.split(',').every((d) => parseFloat(d) <= 0.001),
    durations,
  )
  let referer: string | undefined
  await page.context().route(github, async (route) => {
    referer = route.request().headers().referer
    await route.fulfill({ contentType: 'text/html', body: '<title>GitHub</title>' })
  })
  const [popup] = await Promise.all([page.waitForEvent('popup', { timeout: 5000 }), repo.press('Enter')])
  await popup.waitForURL(github)
  assert.equal(referer, undefined)
  assert(await popup.evaluate(() => window.opener === null))
  await popup.close()
  for (const [i, url] of urls.entries()) {
    await page.route(url, (route) => route.fulfill({ status: 204 }))
    const [req] = await Promise.all([page.waitForRequest(url), links.nth(i).press('Enter')])
    assert(req.isNavigationRequest() && req.frame() === page.mainFrame())
  }
})

// Keep real URL paths and repeated requests. Ignore Vite hashes only for JS and CSS.
function requests(urls: string[]) {
  return urls.map((url) => url.replace(/-[\w-]+\.(js|css)$/, '·$1')).sort()
}

if (baseline && output) {
  for (const engine of ['chromium', 'webkit'])
    for (const mode of ['touch', 'desktop']) {
      const read = (dir: string) =>
        JSON.parse(readFileSync(join(dir, engine + '-' + mode + '.json'), 'utf8'))
      const a = read(baseline)
      const b = read(output)
      assert.deepEqual(b.layout, a.layout)
      assert.deepEqual(requests(b.requests), requests(a.requests))
      assert(b.js.gzip + b.css.gzip <= a.js.gzip + a.css.gzip)
    }
}
