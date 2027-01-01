import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium, webkit, type Locator } from 'playwright'
import { serve } from '../browser.ts'

// Expected desktop geometry and states measured on the Core button and capsule pages.
// Exercise the production CSS, including selector merging by the consumer's bundler.
function style(element: Locator) {
  return element.evaluate((el) => {
    if (!(el instanceof HTMLElement)) throw Error('expected an HTML element')
    const s = getComputedStyle(el)
    return {
      height: el.offsetHeight,
      width: el.offsetWidth,
      color: s.color,
      border: s.borderColor,
      radius: s.borderRadius,
      background: s.backgroundColor,
      clip: s.backgroundClip,
      scale: new DOMMatrix(s.transform).a,
      blur: s.backdropFilter,
      shadow: s.boxShadow,
      duration: s.transitionDuration,
      icon: el.querySelector('svg')?.getBoundingClientRect().width,
    }
  })
}

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' · 文本、幽灵和磨砂按钮的尺寸与交互', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch(
      engine === chromium && process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
    )
    t.after(() => browser.close())
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      colorScheme: 'light',
      viewport: { width: 1200, height: 1000 },
    })
    page.setDefaultTimeout(4000)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(origin + '/components/button/')
    const section = (name: string) => page.getByRole('region', { name, exact: true })
    const normal = page.getByRole('button', { name: '文本按钮', exact: true })
    const start = await style(normal)
    assert.equal(start.height, 34)
    assert.equal(start.radius, '8px')
    assert.equal(start.color, 'rgb(23, 23, 23)')
    assert.equal(start.border, 'rgb(230, 230, 230)')
    assert.equal(start.duration, '0s')
    // Linux WebKit can take several seconds to produce its first stable frame on a cold runner.
    await normal.hover({ timeout: 15_000 })
    assert.equal((await style(normal)).background, 'rgb(233, 231, 226)')
    await page.mouse.down()
    assert.equal((await style(normal)).scale, 1.05)
    await page.mouse.up()
    await section('文本按钮').getByRole('switch').click()
    assert.equal((await style(normal)).color, 'rgb(143, 143, 143)')
    const icons = section('幽灵图标按钮').getByRole('button')
    for (const [i, size, icon] of [
      [0, 44, 20],
      [1, 28, 16],
      [2, 16, 13],
    ] as const) {
      const item = await style(icons.nth(i))
      assert.deepEqual([item.width, item.height, item.icon], [size, size, icon])
    }
    const trigger = icons.first()
    await trigger.hover()
    const tip = page.getByRole('tooltip')
    await tip.waitFor()
    assert.equal(await tip.innerText(), '打开菜单')
    assert.equal((await style(trigger)).scale, 1.02)
    await page.keyboard.press('Escape')
    await tip.waitFor({ state: 'hidden' })
    await page.mouse.move(0, 0)
    await trigger.focus()
    await page.keyboard.press('Tab')
    await tip.waitFor()
    assert.equal(await tip.innerText(), '小号 · 打开菜单')
    await section('幽灵图标按钮').getByRole('switch').click()
    await tip.waitFor({ state: 'hidden' })
    assert(await trigger.isDisabled())

    const glass = section('磨砂图标按钮')
    const first = glass.getByRole('button').first()
    const original = await style(first)
    assert.equal(original.blur, 'blur(14px)')
    assert.notEqual(original.shadow, 'none')
    await glass.getByRole('slider').fill('12')
    assert.notEqual((await style(first)).color, original.color)
    await glass.getByRole('slider').fill('100')
    assert.equal((await style(first)).color, original.color)
    const group = section('磨砂图标按钮组').getByRole('group').first()
    const grouped = await style(group)
    assert.deepEqual([grouped.width, grouped.height, grouped.blur], [88, 44, 'blur(14px)'])
    assert.equal((await style(group.getByRole('button').first())).blur, 'none')
    await section('磨砂图标按钮组').getByRole('switch').click()
    await glass.getByRole('switch').click()
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.waitForFunction(
      () => document.querySelector('input[type=range]')?.getAttribute('value') === '12',
    )
    assert.equal((await style(normal)).background, 'rgb(31, 31, 31)')
    assert(await first.isDisabled())
    assert.equal((await style(first)).color, 'rgb(158, 158, 158)')
    assert.equal((await style(group.getByRole('button').first())).color, (await style(first)).color)
    assert.deepEqual(errors, [])
  })
}

test('胶囊材质、前后缀、关闭与宽度变化', async (t) => {
  const origin = await serve(t, process.cwd())
  const browser = await chromium.launch(
    process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {},
  )
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(3500)
  await page.goto(origin + '/components/button/')
  const chip = page.getByRole('button', { name: '普通胶囊' })
  const base = await style(chip)
  assert.equal(base.height, 27)
  assert.equal(base.icon, undefined)
  assert.equal(base.clip, 'padding-box')
  await chip.hover()
  assert.equal((await style(chip)).clip, 'padding-box')
  await page.mouse.down()
  assert.equal((await style(chip)).clip, 'padding-box')
  await page.mouse.up()
  const sample = page.getByRole('region', { name: '胶囊材质切换' }).getByRole('button')
  assert.equal((await style(sample)).icon, 13)
  await page.getByRole('switch', { name: '切换磨砂态' }).click()
  assert.equal((await style(sample)).blur, 'blur(14px)')
  await page.getByRole('button', { name: '移除可关闭标签' }).click()
  await page.getByRole('button', { name: '恢复可关闭标签' }).click()
  const short = await style(page.getByRole('button', { name: '短标签' }))
  await page.getByRole('switch', { name: '切换长标签' }).click()
  await page.waitForFunction(
    (width) => document.querySelector('[aria-label="胶囊长度切换"] button')!.clientWidth > width,
    short.width,
  )
  assert.equal((await style(page.getByRole('button', { name: '观察宽度变化的长标签' }))).height, 27)
})
