import assert from 'node:assert/strict'
import { trial } from './host.ts'

const base = process.argv.includes('--wdf') ? 'biji-wdf' : 'biji'

await trial(
  base,
  async (page, touch, record) => {
    const open = page.getByRole('button', { name: '打开侧边栏', exact: true })
    const drawer = page.getByRole('dialog', { name: '侧边栏' })
    for (const reducedMotion of ['reduce', 'no-preference'] as const) {
      await page.emulateMedia({ reducedMotion })
      for (const phase of ['immediate', 'settled']) {
        // 上次关闭会聚焦触发器，避免浏览器原生回焦掩盖 WebKit 首次点击的问题。
        await open.blur()
        if (touch) await open.tap()
        else await open.click()
        await drawer.waitFor()
        if (phase === 'settled') {
          await drawer.evaluate(async (el) => {
            await Promise.all(el.getAnimations().map((animation) => animation.finished))
          })
        }
        await page.keyboard.press('Escape')
        await drawer.waitFor({ state: 'hidden' })
        const key = reducedMotion + '-' + phase
        record[key] = await open.evaluate((el) => el === document.activeElement)
        assert.equal(record[key], true, base + ' ' + key + ' 关闭侧栏后未回到打开按钮')
      }
    }
  },
  'guest',
  (page) => page.setViewportSize({ width: 390, height: 844 }),
)
