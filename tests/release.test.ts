import assert from 'node:assert/strict'
import {
  appendFileSync,
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import pkg from '../package.json' with { type: 'json' }
import { buildRegistry } from '../scripts/build-registry.ts'
import { checkOutput, readRegistry } from '../scripts/registry.ts'
import { inventory, sha256, snapshotPath, verifySnapshot } from '../scripts/snapshot.ts'
import { openBrowser, serve } from './browser.ts'
import { makeFixture, previousSource, put, temporaryDirectory } from './consumer/fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  packageSnapshot,
  run,
  shadcn,
  sourceSnapshot,
} from './consumer/host.ts'

test('同一浏览器缓存下撤销测试条目，旧归档仍可读取', async (t) => {
  const { root, probe, retired, publish } = makeFixture(t)
  publish(probe, retired)
  const output = await buildRegistry(root)
  const frozen = temporaryDirectory(t)
  cpSync(output, join(frozen, 'dist/r'), { recursive: true })
  const archive = await serve(t, frozen)
  const origin = await serve(t, root)
  const browser = await openBrowser(t)
  const page = await browser.newPage()
  await page.goto(origin + '/r/registry.json')
  const status = () => page.evaluate(async () => (await fetch('/r/retired.json')).status)
  assert.equal(await status(), 200)
  publish(probe)
  await buildRegistry(root)
  assert.equal(await status(), 404)
  assert.equal(await status(), 404)
  assert.equal((await fetch(origin + '/r/delivery-probe.json')).status, 200)
  assert.equal((await fetch(archive + '/r/retired.json')).status, 200)
})

const first = '0.1.0-preview.1'
const second = '0.1.0-preview.2'
const prefix = (id: string) => '/r/' + id + '/'

test('版本化产物复装、切换推荐文档与回退', { timeout: 480_000 }, async (t) => {
  const archive = process.env.WEIMO_ARCHIVE ? resolve(process.env.WEIMO_ARCHIVE) : temporaryDirectory(t)
  const previous = previousSource(t)
  // The previous catalog may predate a page or one of its component imports.
  const previousSite = process.env.WEIMO_PREVIOUS ? join(process.env.WEIMO_PREVIOUS, 'site') : 'site'
  cpSync(previousSite, join(previous, 'site'), { recursive: true })
  for (const file of [
    'vite.config.ts',
    'tsconfig.json',
    'package.json',
    'pnpm-lock.yaml',
    'index.html',
    'docs/theme-preview.html',
    'docs/theme-preview.css',
    'docs/theme-preview.js',
  ]) {
    cpSync(file, join(previous, file), { recursive: true })
  }
  symlinkSync(resolve('node_modules'), join(previous, 'node_modules'), 'dir')
  const source = (id: string) => (id === first ? previous : process.cwd())
  const itemsFor = (id: string) => readRegistry(source(id)).items
  const publicNames = (id: string) => itemsFor(id).map((item) => item.name)
  const pack = (id: string) =>
    run(source(id), process.execPath, resolve('scripts/snapshot.ts'), id, archive)
  assert.throws(() => snapshotPath(archive, '../1.0.0'))
  const path = (id: string) => snapshotPath(archive, id)
  const dist = (id: string) => join(path(id), 'dist')
  const browser = await openBrowser(t)
  const docs = await browser.newPage()
  async function recommendation(origin: string, id: string) {
    for (const name of publicNames(id)) {
      await docs.goto(origin + '/components/' + name + '/')
      assert.equal(
        await docs.locator('.command').textContent(),
        'npx shadcn@' + pkg.devDependencies.shadcn + ' add ' + origin + prefix(id) + name + '.json',
      )
    }
    await docs.goto(origin + '/guide/')
    assert(
      (await docs.locator('pre').allTextContents()).some((value) =>
        value.includes(origin + prefix(id) + '{name}.json'),
      ),
    )
  }
  async function install(origin: string, id: string, deployed: boolean) {
    const host = temporaryDirectory(t)
    const parts = await createHost(host, 'minimal', origin, prefix(id))
    const original = sourceSnapshot(host)
    if (deployed && id === second) {
      const originalPackages = packageSnapshot(host)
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
        'retired',
        'slider-probe',
      ]) {
        await assert.rejects(shadcn(host, 'add', '@weimo/' + name, '-y'), (error: Error) => {
          const cause = error.cause
          assert(cause instanceof Error && 'stdout' in cause && 'stderr' in cause)
          const report = String(cause.stdout) + String(cause.stderr)
          assert.match(report, /not found|does not exist|404/i)
          assert(report.includes(name), report)
          return true
        })
      }
      assert.deepEqual(sourceSnapshot(host), original)
      assert.deepEqual(packageSnapshot(host), originalPackages)
    }
    const names = publicNames(id)
    const items = names.map((name) =>
      deployed ? '@weimo/' + name : origin + prefix(id) + name + '.json',
    )
    await shadcn(host, 'add', ...items, '-y')
    checkInstallation(host, source(id), parts, original, ...names)
    const installed = sourceSnapshot(host)
    const targets = new Set(itemsFor(id).flatMap((item) => item.files!.map((file) => file.target)))
    assert.equal(installed.size - original.size, targets.size)
    const locks = packageSnapshot(host)
    await shadcn(host, 'add', ...items, '-y')
    assert.deepEqual(sourceSnapshot(host), installed)
    assert.deepEqual(packageSnapshot(host), locks)
    const sample = (name: string) =>
      readFileSync('site/examples/' + name + '.tsx', 'utf8').replaceAll('../../registry/', '@/parts/')
    // Full-page layouts each own their document title, top bar and focus scope.
    for (const name of ['site-shell', 'mini-site'].filter((entry) => names.includes(entry))) {
      await bundle(host, parts, sample(name))
      const layout = await browser.newPage()
      await layout.goto(await serve(t, host))
      await layout.getByRole('button', { name: '切换到浅色主题' }).click()
      await layout.getByRole('button', { name: '切换到深色主题' }).waitFor()
      if (name === 'site-shell') {
        await layout.getByRole('link', { name: '设计令牌' }).click()
        await layout.getByRole('heading', { name: '设计令牌' }).waitFor()
      } else {
        await layout.getByRole('heading', { name: '单页站壳' }).waitFor()
        assert.equal(await layout.locator('aside,dialog,[data-sidebar-variant]').count(), 0)
      }
      await layout.close()
    }
    put(host, 'src/save.tsx', sample('save'))
    const controls = [
      'document-view',
      'document-card',
      'composer',
      'image-cutout',
      'image-uploader',
      'image-viewer',
      'stats',
      'heatmap',
      'sidebar',
      'notice',
      'animated-number',
      'glass-label',
      'card',
      'slider',
      'switch',
      'toolbar',
      'menu',
      'dialog',
    ].filter((name) => names.includes(name))
    for (const name of controls) put(host, 'src/' + name + '.tsx', sample(name))
    const imports = controls
      .map((name, i) => 'import { Example as Control' + i + ' } from "./' + name + '"')
      .join('\n')
    const both = controls.includes('dialog') && controls.includes('menu')
    const nested = both
      ? `
import { Dialog } from '@/parts/weimo/dialog'
import { Menu } from '@/parts/weimo/menu'
function Nested() {
  return <Dialog title="分享" trigger={<button>打开分享</button>}>
    <Menu ariaLabel="范围" items={[{key:'team',label:'团队可见'}]} />
  </Dialog>
}
`
      : ''
    const withDrawer = both && controls.includes('sidebar')
    const drawerDemo = withDrawer
      ? `
import { Sidebar } from '@/parts/weimo/sidebar'
function NestedDrawer(){
 const [open,setOpen]=useState(false)
 const [portal,setPortal]=useState<HTMLDivElement|null>(null)
 return <><button onClick={()=>setOpen(true)}>打开资料</button>
   <Sidebar ariaLabel="资料" open={open} drawerOnly showCloseButton portalRef={setPortal} onClose={()=>setOpen(false)}>
     <Menu ariaLabel="资料操作" portalContainer={portal} items={[{key:'pin',label:'置顶资料'}]}/>
   </Sidebar>
 </>
}
`
      : ''
    const demos = controls.map((_, i) => '<Control' + i + '/>').join('')
    await bundle(
      host,
      parts,
      nested +
        drawerDemo +
        imports +
        '\n' +
        'import { SaveButton } from "./save"\n' +
        sample('linked').replace('function Example()', 'function Linked()') +
        '\nfunction Example(){ return <><SaveButton/><Linked/>' +
        demos +
        (both ? '<Nested/>' : '') +
        (withDrawer ? '<NestedDrawer/>' : '') +
        '</> }',
    )
    const page = await browser.newPage()
    await page.goto(await serve(t, host))
    await page.getByRole('button', { name: '保存笔记' }).click()
    await page.getByRole('button', { name: '已保存' }).waitFor()
    await page.locator('[data-tag="写作/日记"]').click()
    await page.locator('nav').getByRole('button', { name: '写作', exact: true }).click()
    assert.equal(await page.locator('[data-tag="写作"]').getAttribute('aria-current'), 'true')
    if (controls.includes('sidebar')) {
      const notes = page.getByRole('button', { name: '打开笔记目录' })
      await notes.press('Enter')
      const drawer = page.getByRole('dialog', { name: '笔记目录' })
      await drawer.getByRole('button', { name: '关闭侧边栏' }).and(page.locator(':focus')).waitFor()
      await page.keyboard.press('Escape')
      await drawer.waitFor({ state: 'hidden' })
      await notes.and(page.locator(':focus')).waitFor()
    }
    if (withDrawer) {
      const trigger = page.getByRole('button', { name: '打开资料' })
      await trigger.press('Enter')
      const drawer = page.getByRole('dialog', { name: '资料' })
      const menu = drawer.getByRole('button', { name: '资料操作' })
      await drawer.evaluate(async (el) => {
        await Promise.all(el.getAnimations().map((a) => a.finished))
      })
      await menu.press('ArrowDown')
      await drawer.getByRole('menuitem', { name: '置顶资料' }).and(page.locator(':focus')).waitFor()
      const popup = drawer.getByRole('menu')
      await popup.evaluate(async (el) => {
        await Promise.all(el.getAnimations().map((a) => a.finished))
      })
      const bounds = await popup.boundingBox()
      const anchor = await menu.boundingBox()
      assert(
        bounds && anchor && bounds.x < anchor.x + anchor.width && anchor.x < bounds.x + bounds.width,
      )
      await page.keyboard.press('Escape')
      await drawer.getByRole('menu').waitFor({ state: 'detached' })
      await menu.and(page.locator(':focus')).waitFor()
      assert(await drawer.isVisible())
      await page.keyboard.press('Escape')
      await drawer.waitFor({ state: 'hidden' })
      await trigger.and(page.locator(':focus')).waitFor()
    }
    if (controls.includes('notice')) {
      await page.getByRole('button', { name: '显示失败通知' }).click()
      await page.getByRole('alert').filter({ hasText: '同步失败，请重试' }).waitFor()
      await page.getByRole('button', { name: '清除通知' }).click()
      await page.getByText('同步失败，请重试').waitFor({ state: 'detached' })
    }
    if (controls.includes('animated-number')) {
      await page.getByRole('button', { name: '切换正负' }).click()
      await page.getByText('12.50', { exact: true }).waitFor()
    }
    if (controls.includes('glass-label')) await page.getByText('收藏夹', { exact: true }).waitFor()
    if (controls.includes('card')) {
      await page.getByRole('button', { name: '展开元信息' }).click()
      await page.getByText('更新于今天 14:06').waitFor()
    }
    if (controls.includes('composer')) {
      const composer = page.locator('[aria-label="新建内容示例"]')
      await composer.getByRole('button', { name: '新建笔记' }).click()
      await composer.locator('[data-phase=edit]').waitFor()
      await composer.getByRole('textbox', { name: '文档正文' }).fill('演练创建的记录')
      await composer.getByRole('button', { name: '保存编辑' }).click()
      await composer.getByRole('button', { name: '切换到编辑模式' }).waitFor()
      await composer.getByText('演练创建的记录').waitFor()
    }
    if (controls.includes('document-card')) {
      const card = page.locator('[data-phase]').filter({ hasText: '阅读札记' }).first()
      await card.getByRole('button', { name: '切换到编辑模式' }).click()
      const body = card.getByRole('textbox', { name: '文档正文' })
      await body.waitFor()
      await body.fill('演练保留的正文')
      await card.getByRole('button', { name: '保存编辑' }).click()
      await card.getByRole('button', { name: '切换到编辑模式' }).waitFor()
      await card.getByText('演练保留的正文').waitFor()
    }
    if (controls.includes('document-view')) {
      await page.locator('[aria-label="文档阅读示例"] strong').filter({ hasText: '粗体' }).waitFor()
    }
    if (controls.includes('image-cutout')) {
      const image = page.getByRole('img', { name: '几何图透明化结果' })
      await image.waitFor()
      assert.match((await image.getAttribute('src'))!, /^blob:/)
    }
    if (controls.includes('image-uploader')) {
      await page.locator('input[type=file]').setInputFiles('site/assets/image-view.png')
      const preview = page.getByRole('img', { name: 'image-view.png' })
      await preview.waitFor()
      await page.getByRole('button', { name: '清除图片' }).click()
      await preview.waitFor({ state: 'detached' })
    }
    if (controls.includes('image-viewer')) {
      await page.getByRole('img', { name: '示例文档' }).dblclick()
      const viewer = page.getByRole('dialog', { name: '示例文档' })
      await viewer.waitFor()
      await viewer.getByRole('button', { name: '关闭对话框' }).click()
      await viewer.waitFor({ state: 'detached' })
    }
    if (controls.includes('stats')) {
      const stats = page.getByRole('group', { name: '笔记统计' })
      await stats.getByText('1.2', { exact: true }).waitFor()
      assert.deepEqual(await stats.locator(':scope > div > span:last-child').allTextContents(), [
        '笔记',
        '万字',
        '天',
      ])
    }
    if (controls.includes('heatmap')) {
      const today = page.locator('[aria-current=date]')
      await today.click()
      assert.equal(await today.getAttribute('aria-pressed'), 'true')
    }
    if (controls.includes('slider')) {
      const slider = page.getByRole('slider', { name: '播放速度' })
      await slider.press('ArrowRight')
      assert.equal(await slider.inputValue(), '1.25')
    }
    if (controls.includes('switch')) {
      const toggle = page.getByRole('switch', { name: '启用' })
      await toggle.press('Space')
      assert.equal(await toggle.isChecked(), false)
    }
    if (controls.includes('menu')) {
      await page.getByRole('button', { name: '笔记命令' }).click()
      await page.getByRole('menuitem', { name: '编辑笔记' }).click()
      await page.getByText('正在编辑', { exact: true }).waitFor()
    }
    if (controls.includes('dialog')) {
      await page.getByRole('button', { name: '编辑标题' }).click()
      await page.getByRole('textbox', { name: '标题' }).fill('周末计划')
      await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await page.getByText('周末计划', { exact: true }).waitFor()
      await page.getByRole('button', { name: '编辑标题' }).and(page.locator(':focus')).waitFor()
    }
    if (both) {
      const trigger = page.getByRole('button', { name: '打开分享' })
      await trigger.press('Enter')
      await page.getByRole('button', { name: '范围' }).press('ArrowDown')
      // Verify keyboard entry before sending Esc, including when the portal has just mounted.
      await page.getByRole('menuitem', { name: '团队可见' }).and(page.locator(':focus')).waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('menu').waitFor({ state: 'detached' })
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === '范围')
      assert.equal(await page.getByRole('dialog').getAttribute('data-state'), 'open')
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await page.waitForFunction(() => document.activeElement?.textContent === '打开分享')
    }
    if (controls.includes('toolbar')) {
      const favorite = page
        .getByRole('toolbar', { name: '笔记操作' })
        .getByRole('button', { name: '收藏' })
      await favorite.click()
      assert.equal(await favorite.getAttribute('aria-pressed'), 'true')
    }
    await page.close()
  }

  for (const id of [first, second]) {
    await pack(id)
    checkOutput(source(id), join(dist(id), 'r', id))
    const files = verifySnapshot(archive, id)
    const origin = await serve(t, path(id))
    await recommendation(origin, id)
    await install(origin, id, false)
    t.diagnostic(id + ' · tree.json ' + files['r/' + id + '/tree.json'])
  }
  await assert.rejects(pack(second), (error: Error) => String(error.cause).includes('EEXIST'))
  const corrupt = temporaryDirectory(t)
  cpSync(path(second), join(corrupt, second), { recursive: true })
  appendFileSync(join(corrupt, second, 'dist', 'r', second, 'tree.json'), ' ')
  assert.throws(() => verifySnapshot(corrupt, second), /快照文件或内容有变化/)

  const deploy = temporaryDirectory(t)
  const live = join(deploy, 'dist')
  mkdirSync(live)
  const origin = await serve(t, deploy)
  // CLI installs and snapshot checks can outlive the preview server's idle sockets.
  // Check each deployment route over a fresh connection, including after rollback.
  const probe = (route: string) => fetch(origin + route, { headers: { Connection: 'close' } })
  async function publishRegistry(id: string) {
    const output = join(live, 'r', id)
    const files = verifySnapshot(archive, id)
    mkdirSync(join(live, 'r'), { recursive: true })
    mkdirSync(output)
    cpSync(join(dist(id), 'r', id), output, { recursive: true })
    for (const name of [...publicNames(id), 'registry']) {
      const route = prefix(id) + name + '.json'
      const response = await probe(route)
      assert.equal(response.status, 200)
      assert.equal(sha256(new Uint8Array(await response.arrayBuffer())), files[route.slice(1)])
    }
    const absent = publicNames(second).filter((name) => !publicNames(id).includes(name))
    for (const name of [
      ...absent,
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
      'tag-actions',
      'tree-state',
      'theme',
      'retired',
      'slider-probe',
      'toolbar-button',
      'unknown',
    ]) {
      assert.equal((await probe(prefix(id) + name + '.json')).status, 404, name)
    }
  }
  async function switchDocs(id: string) {
    const files = verifySnapshot(archive, id)
    for (const entry of readdirSync(live)) {
      if (entry !== 'r') rmSync(join(live, entry), { recursive: true })
    }
    for (const entry of readdirSync(dist(id))) {
      if (entry !== 'r') cpSync(join(dist(id), entry), join(live, entry), { recursive: true })
    }
    const actual = inventory(live)
    for (const [file, hash] of Object.entries(files)) assert.equal(actual[file], hash, file)
    await recommendation(origin, id)
  }
  await publishRegistry(first)
  await switchDocs(first)
  await publishRegistry(second)
  await recommendation(origin, first)
  await install(origin, second, true)
  await switchDocs(second)
  await switchDocs(first)
  await install(origin, first, true)
  for (const id of [first, second]) {
    checkOutput(source(id), join(live, 'r', id))
    verifySnapshot(archive, id)
  }
  for (const route of [
    '/r/button.json',
    '/manifest.json',
    '/package.json',
    '/registry/weimo/tree.tsx',
  ]) {
    assert.equal((await probe(route)).status, 404)
  }
})
