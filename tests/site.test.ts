import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Project } from 'ts-morph'
import { chromium, webkit } from 'playwright'
import { openBrowser, serve } from './browser.ts'
import { readRegistry } from '../scripts/registry.ts'
import pkg from '../package.json' with { type: 'json' }

test('组件目录与 Registry 一致，详情页和接入指南可直接访问', async (t) => {
  const origin = await serve(t, process.cwd())
  const manifest = readRegistry(process.cwd())
  assert.deepEqual(await (await fetch(origin + '/r/registry.json')).json(), manifest)
  for (const name of [
    'row',
    'menu-item',
    'menu-trigger',
    'dialog-panel',
    'dialog-close',
    'glass',
    'card-header',
    'notice-ring',
    'sidebar-panel',
    'sidebar-drawer',
    'site-bar',
    'site-navigation',
    'heat-color',
    'heatmap-cell',
    'image-mode-menu',
    'image-file',
    'image-pixels',
    'cutout-cache',
    'rich-editor',
    'document-editor',
    'document-extensions',
    'editor-session',
    'card-shell',
    'card-morph',
    'dialog-viewport',
    'viewport-focus',
    'composer-shell',
    'tree-state',
    'tag-actions',
    'delivery-probe',
    'slider-probe',
    'toolbar-button',
    'retired',
    'theme',
    'missing',
    'capsule-button',
    'text-button',
  ]) {
    assert.equal((await fetch(origin + '/r/' + name + '.json')).status, 404, name)
  }

  for (const path of ['/components/button', '/components/button/', '/guide', '/guide/']) {
    assert.equal((await fetch(origin + path)).status, 200, path)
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
  await page.waitForURL(origin + '/components/button/')
  await page.reload()
  await page.getByRole('heading', { name: '按钮', level: 1 }).waitFor({ state: 'attached' })
  assert.deepEqual(
    await page.locator('aside a[href^="/components/"]').allTextContents(),
    manifest.items.map((item) => item.title),
  )
  assert.doesNotMatch(await page.locator('body').innerText(), /delivery-probe|retired/)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  const copy = async (name: string, expected: string) => {
    await button(name).click()
    await button(name).getByText('已复制').waitFor()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected)
  }
  const examples = page.locator('#examples')
  assert.equal(await examples.getAttribute('open'), null)
  await page.locator('summary').filter({ hasText: '按需安装' }).click()
  const command = 'npx shadcn@' + pkg.devDependencies.shadcn + ' add ' + origin + '/r/button.json'
  assert.equal(await page.locator('.command').innerText(), command)
  await copy('复制命令', command)
  assert.equal((await fetch(origin + '/r/button.json')).status, 200)
  await examples.locator('summary').click()
  await page.getByRole('textbox', { name: '组件目录' }).fill('@/parts')
  const code = page.locator('#examples pre code')
  for (const name of ['文字', '图标', '胶囊']) {
    await button(name).click()
    const snippet = await code.innerText()
    assert.match(snippet, /^export default function /m)
    assert.match(snippet, /from '@\/parts\/weimo\/button'/)
    await copy('复制代码', snippet)
  }
  await button('移除待读标签').click()
  await button('恢复标签').click()
  await button('图标').click()
  await button('收藏笔记').click()
  assert.equal(await button('收藏笔记').getAttribute('aria-pressed'), 'true')
  await button('文字').click()
  await button('保存笔记').click()
  assert(await button('已保存').isDisabled())
  await button('重置示例').click()
  assert(await button('保存笔记').isEnabled())

  for (const width of [320, 390, 699, 700, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page
      .locator(width >= 700 ? '[data-sidebar-variant=normal]' : '[data-sidebar-variant=drawer]')
      .waitFor({ state: 'attached' })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await page.locator('aside').isVisible(), width >= 700)
    assert.equal(await button('打开侧边栏').isVisible(), width < 700)
  }
  await page.getByRole('link', { name: '首次接入' }).click()
  await page.locator('pre').first().waitFor()
  assert.equal(
    JSON.parse(await page.locator('pre').nth(1).innerText()).registries['@weimo'],
    origin + '/r/{name}.json',
  )
  await page.getByRole('link', { name: '查看按钮用法' }).click()
  await examples.locator('pre').waitFor()
  const position = await examples.boundingBox()
  assert(position && position.y >= 0 && position.y < page.viewportSize()!.height)
  await page.goBack()
  await page.getByRole('link', { name: '返回组件目录' }).click()
  await page.waitForURL(origin + '/components/button/')
  await button('蓝色').click()
  await button('切换到浅色主题').click()
  await button('切换到深色主题').click()
  await page.getByRole('link', { name: '品牌主题' }).click()
  await page.locator('#palette button').first().waitFor()
  assert.equal(await page.locator('html').getAttribute('data-wm-brand'), 'blue')
  assert.equal(await page.locator('html').getAttribute('data-wm-mode'), 'dark')
  await page.locator('[data-brand="orange-blue"]').click()
  assert.equal(await page.locator('#brand').inputValue(), '#ff7926')
  await page.locator('.wordmark').click()
  await page.waitForURL(origin + '/components/button/')
  assert.deepEqual(errors, [])
})

for (const engine of [chromium, webkit]) {
  test(engine.name() + ' · 窄屏侧栏与遮罩同步进退，减少动态效果时立即切换', async (t) => {
    const origin = await serve(t, process.cwd())
    const browser = await engine.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'no-preference',
    })
    page.setDefaultTimeout(3500)
    await page.goto(origin + '/components/button/')
    const drawer = page.locator('dialog')
    const open = page.getByRole('button', { name: '打开侧边栏' })
    const close = page.getByRole('button', { name: '关闭侧边栏' })
    // 采样同一帧的面板和遮罩，不依赖机器跑帧速度。
    for (const trigger of [open, close]) {
      const sample = await trigger.evaluate(async (button) => {
        ;(button as HTMLButtonElement).click()
        // React commits the controlled open state on the next microtask, before paint.
        await Promise.resolve()
        const dialog = document.querySelector('dialog')!
        const motion = dialog.getAnimations({ subtree: true })
        const frame = (ms: number) => {
          for (const animation of motion) animation.currentTime = ms
          const mask = getComputedStyle(dialog, '::backdrop')
          return {
            left: dialog.getBoundingClientRect().left,
            opacity: Number(mask.opacity),
            blur: mask.backdropFilter,
          }
        }
        const frames = { start: frame(0), mid: frame(150), end: frame(300) }
        for (const animation of motion) animation.finish()
        return frames
      })
      const [hidden, shown] = trigger === open ? [sample.start, sample.end] : [sample.end, sample.start]
      assert.equal(hidden.left, -290)
      assert.equal(hidden.opacity, 0)
      assert.equal(shown.left, 12)
      assert.equal(shown.opacity, 1)
      assert.equal(shown.blur, 'blur(4px)')
      assert(sample.mid.left > hidden.left && sample.mid.left < shown.left)
      assert(sample.mid.opacity > 0 && sample.mid.opacity < 1)
      assert.notEqual(sample.mid.blur, hidden.blur)
      assert.notEqual(sample.mid.blur, shown.blur)
    }
    await drawer.waitFor({ state: 'hidden' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open.click()
    assert.equal(await drawer.evaluate((el) => el.getAnimations({ subtree: true }).length), 0)
    await page.mouse.click(360, 400)
    assert(!(await drawer.isVisible()))
  })
}

test('移动侧栏支持 Esc 和焦点恢复，启用开关与背景灰度各自独立', async (t) => {
  const origin = await serve(t, process.cwd())
  const browser = await openBrowser(t)
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    colorScheme: 'dark',
  })
  page.setDefaultTimeout(3500)
  await page.goto(origin + '/components/button/')
  const open = page.getByRole('button', { name: '打开侧边栏' })
  await open.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert(await open.evaluate((el) => el === document.activeElement))
  await open.tap()
  await page.getByRole('button', { name: '蓝色' }).tap()
  assert.equal(await page.locator('html').getAttribute('data-wm-brand'), 'blue')
  const toggle = page.getByRole('switch', { name: '启用文本按钮' })
  await toggle.tap()
  assert(await page.getByRole('button', { name: '文本按钮', exact: true }).isDisabled())
  assert(await page.getByRole('button', { name: '极小号菜单' }).isEnabled())
  await toggle.tap()
  const gray = page.getByRole('slider').first()
  assert.equal(await gray.inputValue(), '12')
  await gray.fill('55')
  assert.equal(await page.getByRole('slider').last().inputValue(), '12')
  assert.match(
    await page
      .locator('.preview .canvas')
      .nth(2)
      .evaluate((el) => getComputedStyle(el).backgroundImage),
    /gradient/,
  )
  for (const target of await page.locator('.preview .canvas button').all()) {
    const box = await target.boundingBox()
    assert(box && box.height >= 44 && box.width >= 44)
  }
})

test('逐页核对公开导出、组件自有属性、安装命令与依赖', async (t) => {
  const origin = await serve(t, process.cwd())
  const browser = await openBrowser(t)
  const page = await browser.newPage({ viewport: { width: 320, height: 860 } })
  const project = new Project({ tsConfigFilePath: 'tsconfig.json', skipAddingFilesFromTsConfig: true })
  project.addSourceFilesAtPaths('registry/weimo/*.tsx')
  const readme = readFileSync('README.md', 'utf8').split('\n')
  const manifest = readRegistry(process.cwd())
  const published = manifest.homepage + 'r/' + pkg.version + '/'
  const cli = 'npx shadcn@' + pkg.devDependencies.shadcn + ' add '
  assert(readme.join('\n').includes(cli + 'http://127.0.0.1:4173/r/button.json'))
  for (const { name, dependencies, files } of manifest.items) {
    const path = '/r/' + name + '.json'
    assert(readme.includes(cli + published + name + '.json'), name)
    await page.goto(origin + '/components/' + name + '/')
    const api = page.locator('#api')
    await api.locator('summary').click()
    const entry = project.getSourceFileOrThrow('registry/weimo/' + name + '.tsx')
    const component = await api.locator('summary code').innerText()
    const types = await api.locator('.api-types code').allTextContents()
    assert.deepEqual(
      [component, ...types].sort(),
      [...entry.getExportedDeclarations().keys()].sort(),
      name,
    )
    const props = entry.getTypeAliasOrThrow(component + 'Props').getType()
    const documented = await api.locator('dt code').allTextContents()
    assert.equal(documented.length, new Set(documented).size, name)
    // Include shared options such as SiteProps and SessionOptions, excluding inherited JSX attributes.
    for (const property of props.getProperties()) {
      if (
        property
          .getDeclarations()
          .some((d) => d.getSourceFile().getFilePath().includes('/registry/weimo/'))
      ) {
        assert(documented.includes(property.getName()), name + ' 缺少属性 ' + property.getName())
      }
    }
    await page.locator('summary').filter({ hasText: '按需安装' }).click()
    assert.equal(await page.locator('.command').innerText(), cli + origin + path)
    assert.deepEqual(await page.locator('.packages code').allTextContents(), dependencies ?? [], name)
    assert((await page.locator('body').innerText()).includes('写入 ' + files!.length + ' 个文件'), name)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, name)
  }
})
