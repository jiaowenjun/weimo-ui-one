import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'

const preview = pathToFileURL(resolve('docs/theme-preview.html')).href

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' · 主题、对比度与交互', async (t) => {
    const browser = await engine.launch(
      engine === chromium && process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
    )
    t.after(() => browser.close())
    const page = await browser.newPage({ colorScheme: 'light' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(4000)
    await page.goto(preview)
    const min = { action: Infinity, selection: Infinity, focus: Infinity }
    for (const mode of ['light', 'dark']) {
      await page.click('[data-mode="' + mode + '"]')
      const statusColors = new Set()
      for (const brand of ['orange-blue', 'blue', 'orange']) {
        await page.click('[data-brand="' + brand + '"]')
        const check = await page.evaluate(() => {
          const ratios = {}
          function compare(fg, bg, threshold = 4.5) {
            const value = ratio(fg, bg)
            if (value < threshold) throw Error(fg + '/' + bg + ' contrast: ' + value)
            ratios[fg + '/' + bg] = value
          }
          for (const role of ['action', 'action-hover', 'action-pressed', 'danger'])
            compare('on-action', role)
          for (const surface of ['surface', 'canvas', 'subtle']) {
            for (const text of ['text', 'muted', 'danger', 'warning', 'success', 'info', 'action-ink'])
              compare(text, surface)
            for (const color of ['focus', 'control']) compare(color, surface, 3)
          }
          compare('selected-ink', 'selected')
          compare('focus', 'selected', 3)
          return {
            action: ratios['on-action/action'],
            selection: ratios['selected-ink/selected'],
            focus: ratios['focus/selected'],
            brand: readColor('key').hex,
            accent: readColor('support').hex,
            status: ['info', 'success', 'warning', 'danger'].map((key) => readColor(key).hex).join(','),
          }
        })
        assert.equal(check.brand, brand === 'blue' ? '#3264ED' : '#FF7926')
        assert.equal(check.accent, brand === 'orange' ? '#FF7926' : '#3264ED')
        for (const key of Object.keys(min)) min[key] = Math.min(min[key], check[key])
        statusColors.add(check.status)
      }
      assert.equal(statusColors.size, 1)
    }
    t.diagnostic('Minimum contrast ' + JSON.stringify(min))
    await page.click('[data-mode="auto"]')
    const foreground = () => page.evaluate(() => readColor('text').hex)
    const light = await foreground()
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    assert.notEqual(await foreground(), light)
    assert.equal(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--wm-motion').trim(),
      ),
      '0ms',
    )

    await page.fill('#brand', '#006b56')
    await page.fill('#accent', '#7541d0')
    assert.deepEqual(await page.evaluate(() => [readColor('key').hex, readColor('support').hex]), [
      '#006B56',
      '#7541D0',
    ])
    await page.click('[data-brand="orange-blue"]')
    assert.equal(await page.evaluate(() => readColor('key').hex), '#FF7926')
    await page.click('[data-tag="阅读"]')
    await page.click('#add')
    await page.fill('#subject', '主题试验')
    await page.click('#save')
    assert.equal(await page.innerText('#noteTitle'), '主题试验')
    await page.click('#remove')
    await page.click('#save')
    assert.equal(await page.innerText('#noteTitle'), '书页之间')
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }
    // Exercise the actual stylesheet in a plain host without preview styles.
    await page.setContent(`<style>body { color-scheme: light; --primary: hotpink }</style>
      <div id="host">
        <section data-wm-brand="blue" data-wm-mode="dark">
          <div data-wm-ui id="outside"></div>
          <section data-wm-brand="orange" data-wm-mode="light">
            <div data-wm-ui id="inside"></div>
            <div id="portal"><div data-wm-ui id="popup"></div></div>
          </section>
        </section>
      </div>`)
    await page.addStyleTag({ path: resolve('registry/weimo/_internal/theme.css') })
    const values = await page.evaluate(() => {
      function get(id) {
        const el = document.getElementById(id)
        el.style.color = 'var(--wm-key)'
        el.style.backgroundColor = 'var(--wm-surface)'
        const style = getComputedStyle(el)
        return [style.color, style.backgroundColor]
      }
      const host = getComputedStyle(document.getElementById('host'))
      const before = [get('outside'), get('inside'), get('popup')]
      document.getElementById('inside').parentElement.dataset.wmBrand = 'blue'
      return [
        host.getPropertyValue('--wm-action'),
        host.getPropertyValue('--primary').trim(),
        ...before,
        get('popup'),
        get('outside'),
      ]
    })
    const [leak, primary, outer, inner, popup, changed, original] = values
    assert.equal(leak, '')
    assert.equal(primary, 'hotpink')
    assert.deepEqual(outer, original)
    assert.deepEqual(inner, popup)
    assert.notEqual(inner[0], outer[0])
    assert.notEqual(inner[1], outer[1])
    assert.deepEqual(changed, [outer[0], inner[1]])
    assert.deepEqual(errors, [])
  })
}
