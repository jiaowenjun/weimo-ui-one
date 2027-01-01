import assert from 'node:assert/strict'
import { test } from 'node:test'
import axe from 'axe-core'
import { chromium, firefox } from 'playwright'
import catalog from '../../registry.json' with { type: 'json' }
import { serve } from '../browser.ts'
import { expand, visit } from './pages.ts'

for (const engine of [chromium, firefox]) {
  test(engine.name() + ' · 组件页、展开的示例与安装说明通过 axe 检查', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const issues: string[] = []
    const review = new Set<string>()
    for (const width of [1160, 320]) {
      const page = await browser.newPage({
        viewport: { width, height: 920 },
        colorScheme: width === 320 ? 'dark' : 'light',
        reducedMotion: 'reduce',
      })
      await page.addInitScript({ content: axe.source })
      page.on('pageerror', (e) => issues.push(e.message))
      for (const { name } of catalog.items) {
        await visit(page, origin, name)
        await expand(page)
        const report = await page.evaluate(async () => {
          const { violations, incomplete } = await axe.run(document)
          // axe reports names on plain divs as incomplete. Require a suitable
          // semantic role even if a browser happens to expose the name.
          const invalid = incomplete.filter((rule) => rule.id === 'aria-prohibited-attr')
          return {
            violations: [...violations, ...invalid].map((rule) => [
              rule.id,
              rule.nodes.map((node) => node.target),
            ]),
            review: incomplete.map((rule) => rule.id),
          }
        })
        if (report.violations.length)
          issues.push(name + ' ' + width + ' ' + JSON.stringify(report.violations))
        for (const rule of report.review) review.add(rule)
      }
      await page.close()
    }
    t.diagnostic('需人工判断的规则类别 ' + [...review].sort().join(', '))
    assert.deepEqual(issues, [])
  })
}
