import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from 'ts-morph'
import { buildRegistry } from '../scripts/build-registry.ts'
import { checkOutput, readRegistry } from '../scripts/registry.ts'
import { makeFixture, put } from './consumer/fixture.ts'

test('正式清单只允许成品，不暴露测试条目或私有入口', () => {
  const catalog = readRegistry(process.cwd())
  for (const { name } of catalog.items) {
    assert(
      ![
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
        'theme',
        'delivery-probe',
        'retired',
      ].includes(name),
    )
  }
})

test('button 仅安装入口、样式、私有底图采样与共享主题，且不附带运行依赖', () => {
  const item = readRegistry(process.cwd()).items.find((entry) => entry.name === 'button')
  assert(item?.files)
  assert.deepEqual(item.dependencies ?? [], [])
  assert.deepEqual(item.files.map((file) => file.target).sort(), [
    '@components/weimo/_internal/glass.ts',
    '@components/weimo/_internal/theme.css',
    '@components/weimo/button.module.css',
    '@components/weimo/button.tsx',
  ])
})

test('标签导航只导出成品与约定类型，两个入口可以独立安装', () => {
  const project = new Project({ skipAddingFilesFromTsConfig: true })
  const catalog = readRegistry(process.cwd())
  for (const [name, symbols, count] of [
    ['tree', ['TagNode', 'TagTree', 'TagTreeProps'], 5],
    ['breadcrumb', ['TagBreadcrumb', 'TagBreadcrumbProps'], 3],
  ] as const) {
    const item = catalog.items.find((entry) => entry.name === name)
    assert(item?.files)
    assert.equal(item.files.length, count)
    assert.deepEqual(item.dependencies, ['@radix-ui/react-dropdown-menu@2.3.3'])
    const entry = project.addSourceFileAtPath('registry/weimo/' + name + '.tsx')
    assert.deepEqual(
      entry
        .getExportSymbols()
        .map((symbol) => symbol.getName())
        .sort(),
      symbols,
    )
  }
})

test('控件仅导出成品与约定类型，单装只带本项源码、样式与主题', () => {
  const project = new Project({ skipAddingFilesFromTsConfig: true })
  const catalog = readRegistry(process.cwd())
  for (const [name, symbols, deps] of [
    ['card', ['Card', 'CardProps'], []],
    ['glass-label', ['GlassLabel', 'GlassLabelProps'], []],
    ['animated-number', ['AnimatedNumber', 'AnimatedNumberProps'], []],
    ['notice', ['Notice', 'NoticeProps'], []],
    ['sidebar', ['Sidebar', 'SidebarProps'], []],
    ['slider', ['Slider', 'SliderProps'], []],
    ['switch', ['Switch', 'SwitchProps'], []],
    ['dialog', ['Dialog', 'DialogProps'], ['@radix-ui/react-dialog@1.3.8']],
    ['menu', ['Menu', 'MenuItem', 'MenuProps'], ['@radix-ui/react-dropdown-menu@2.3.3']],
    ['toolbar', ['Toolbar', 'ToolbarProps'], []],
  ] as const) {
    const entry = catalog.items.find((item) => item.name === name)
    assert(entry?.files)
    assert.deepEqual(entry.dependencies ?? [], deps)
    assert.deepEqual(entry.files.map((f) => f.target).sort(), [
      ...(['glass-label', 'notice'].includes(name)
        ? ['@components/weimo/_internal/glass.module.css', '@components/weimo/_internal/glass.ts']
        : []),
      '@components/weimo/_internal/theme.css',
      '@components/weimo/' + name + '.module.css',
      '@components/weimo/' + name + '.tsx',
    ])
    const file = project.addSourceFileAtPath('registry/weimo/' + name + '.tsx')
    assert.deepEqual(
      file
        .getExportSymbols()
        .map((s) => s.getName())
        .sort(),
      symbols,
    )
  }
})

test('私有条目不能通过独立安装名发布', (t) => {
  const { root, probe, publish } = makeFixture(t)
  publish({ ...probe, type: 'registry:internal' })
  assert.throws(() => readRegistry(root), /只能发布成品/)
  publish({ ...probe, name: 'row' })
  assert.throws(() => readRegistry(root), /私有名称/)
})

test('拒绝把站点或测试文件打进组件', (t) => {
  const { root, prepend } = makeFixture(t)
  prepend('delivery-probe.tsx', 'import "../../site/main"')
  assert.throws(() => readRegistry(root), /越界引用/)
})

test('引用遗漏的私有文件', (t) => {
  const { root, probe, publish } = makeFixture(t)
  probe.files = probe.files.filter((file) => !file.path.endsWith('next.ts'))
  publish(probe)
  assert.throws(() => readRegistry(root), /缺少本地文件.*next/)
})

test('未声明的 npm 依赖', (t) => {
  const { root, probe, publish } = makeFixture(t)
  probe.dependencies = []
  publish(probe)
  assert.throws(() => readRegistry(root), /未声明依赖 clsx/)
})

for (const [source, error] of [
  ['import type { Model } from "./missing"', /缺少本地文件/],
  ['export { action } from "./actions"', /缺少本地文件/],
  ['const lazy = () => import("./menu")', /缺少本地文件/],
  ['const lazy = () => import(variable)', /字面量/],
  ['import { helper } from "@/lib/utils"', /未声明依赖/],
  ['import { menu } from "@radix-ui/react-menu"', /未声明依赖 @radix-ui\/react-menu/],
] as const) {
  test('拒绝不完整的导入 ' + source, (t) => {
    const { root, prepend } = makeFixture(t)
    prepend('delivery-probe.tsx', source)
    assert.throws(() => readRegistry(root), error)
  })
}

test('CSS 资源必须随组件交付', (t) => {
  const { root, prepend } = makeFixture(t)
  prepend('delivery-probe.module.css', '.icon { background: url("./missing.svg") }')
  assert.throws(() => readRegistry(root), /缺少本地文件.*svg/)
})

test('私有实现不能反向引用入口', (t) => {
  const { root, prepend } = makeFixture(t)
  prepend('_internal/next.ts', 'import "../delivery-probe"')
  assert.throws(() => readRegistry(root), /循环引用/)
})

test('拒绝两个来源写入同一目标', (t) => {
  const { root, probe, retired, publish } = makeFixture(t)
  retired.files[0]!.target = probe.files[0]!.target
  publish(probe, retired)
  assert.throws(() => readRegistry(root), /目标冲突/)
})

test('拒绝改写宿主 UI 目录或样式', (t) => {
  const { root, probe, publish } = makeFixture(t)
  probe.files[0]!.target = '@ui/button.tsx'
  publish(probe)
  assert.throws(() => readRegistry(root), /安装目标错误/)
  put(root, 'registry.json', {
    name: 'weimo',
    homepage: 'https://example.invalid',
    items: [{ ...probe, css: { body: {} } }],
  })
  assert.throws(() => readRegistry(root), /不支持的清单字段 css/)
})

test('检测残留和内容漂移，重新构建移除旧条目', async (t) => {
  const { root, probe, retired, publish } = makeFixture(t)
  publish(probe, retired)
  const output = await buildRegistry(root)
  const stale = readFileSync(join(output, 'retired.json'), 'utf8')
  publish(probe)
  await buildRegistry(root)
  checkOutput(root, output)
  put(output, 'retired.json', stale)
  assert.throws(() => checkOutput(root, output), /产物文件集合/)
  await buildRegistry(root)
  put(output, 'delivery-probe.json', '{}')
  assert.throws(() => checkOutput(root, output), /条目与源码不符/)
})

test('应用布局完整复用侧栏、按钮和标签，只导出站点 API', () => {
  const items = readRegistry(process.cwd()).items
  const shell = items.find((item) => item.name === 'site-shell')!
  assert.deepEqual(shell.dependencies, ['lucide-react@1.97.0'])
  for (const name of ['sidebar', 'button', 'glass-label']) {
    for (const file of items.find((item) => item.name === name)!.files!) {
      assert.deepEqual(
        shell.files!.find((part) => part.path === file.path),
        file,
      )
    }
  }
  const source = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
    'registry/weimo/site-shell.tsx',
  )
  assert.deepEqual(
    source
      .getExportSymbols()
      .map((s) => s.getName())
      .sort(),
    ['SiteNavigationGroup', 'SiteNavigationItem', 'SiteShell', 'SiteShellProps', 'ThemeMode'],
  )
})

test('组合入口拒绝只复制局部文件和私有模块反向引用', (t) => {
  const { root, probe, retired, publish, prepend } = makeFixture(t)
  const [entry, style] = retired.files
  assert(entry && style)
  prepend('delivery-probe.tsx', 'import "./retired"')
  probe.files.push(entry)
  publish(probe, retired)
  assert.throws(() => readRegistry(root), /缺少组合文件/)
  probe.files.push(style)
  publish(probe, retired)
  readRegistry(root)
  prepend('_internal/next.ts', 'import "../retired"')
  assert.throws(() => readRegistry(root), /从私有模块导入成品/)
})

test('轻量页面只组合按钮和共享页面逻辑，单装不带侧栏、抽屉或标题标签', () => {
  const items = readRegistry(process.cwd()).items
  const mini = items.find((item) => item.name === 'mini-site')!
  const button = items.find((item) => item.name === 'button')!
  assert.deepEqual(
    mini.files!.map((file) => file.path).sort(),
    [
      ...button.files!.map((file) => file.path),
      ...[
        'mini-site.tsx',
        'mini-site.module.css',
        '_internal/site.tsx',
        '_internal/site.module.css',
      ].map((path) => 'registry/weimo/' + path),
    ].sort(),
  )
})

test('热力图独立安装，只公开成品与数据类型，日期模型和色阶保持私有', () => {
  const item = readRegistry(process.cwd()).items.find(({ name }) => name === 'heatmap')!
  assert.deepEqual(item.dependencies ?? [], [])
  assert.deepEqual(item.files!.map((file) => file.path).sort(), [
    'registry/weimo/_internal/heatmap.ts',
    'registry/weimo/_internal/theme.css',
    'registry/weimo/heatmap.module.css',
    'registry/weimo/heatmap.tsx',
  ])
  const source = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
    'registry/weimo/heatmap.tsx',
  )
  assert.deepEqual([...source.getExportedDeclarations().keys()].sort(), [
    'Heatmap',
    'HeatmapCell',
    'HeatmapDailyCount',
    'HeatmapProps',
  ])
})

test('统计组只组合完整滚动数字，不含热力图或额外依赖', () => {
  const items = readRegistry(process.cwd()).items
  const stats = items.find(({ name }) => name === 'stats')!
  const number = items.find(({ name }) => name === 'animated-number')!
  assert.deepEqual(stats.dependencies ?? [], [])
  assert.deepEqual(
    stats.files!.map((file) => file.path).sort(),
    [
      ...number.files!.map((file) => file.path),
      'registry/weimo/stats.tsx',
      'registry/weimo/stats.module.css',
    ].sort(),
  )
})

test('图片查看组合对话框、菜单与磨砂按钮，只公开成品和展示模式类型', () => {
  const items = readRegistry(process.cwd()).items
  const viewer = items.find(({ name }) => name === 'image-viewer')!
  const files = new Set(
    items
      .filter((item) => ['dialog', 'menu', 'button'].includes(item.name))
      .flatMap((item) => item.files!.map((file) => file.path)),
  )
  assert.deepEqual(
    viewer.files!.map((file) => file.path).sort(),
    [...files, 'registry/weimo/image-viewer.tsx', 'registry/weimo/image-viewer.module.css'].sort(),
  )
  const source = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
    'registry/weimo/image-viewer.tsx',
  )
  assert.deepEqual([...source.getExportedDeclarations().keys()].sort(), [
    'ImageViewer',
    'ImageViewerMode',
    'ImageViewerProps',
  ])
})

test('上传器完整复用图片查看，文件处理无独立入口', () => {
  const items = readRegistry(process.cwd()).items
  const uploader = items.find(({ name }) => name === 'image-uploader')!
  const viewer = items.find(({ name }) => name === 'image-viewer')!
  assert.deepEqual(uploader.dependencies, viewer.dependencies)
  assert.deepEqual(
    uploader.files!.map((file) => file.path).sort(),
    [
      ...viewer.files!.map((file) => file.path),
      'registry/weimo/image-uploader.tsx',
      'registry/weimo/image-uploader.module.css',
      'registry/weimo/_internal/image-file.ts',
    ].sort(),
  )
})

test('图片去底色可独立安装，采样和缓存仅作内部文件', () => {
  const item = readRegistry(process.cwd()).items.find((item) => item.name === 'image-cutout')!
  assert.deepEqual(item.dependencies ?? [], [])
  assert.deepEqual(item.files!.map((file) => file.path).sort(), [
    'registry/weimo/_internal/cutout-cache.ts',
    'registry/weimo/_internal/image-pixels.ts',
    'registry/weimo/_internal/theme.css',
    'registry/weimo/image-cutout.module.css',
    'registry/weimo/image-cutout.tsx',
  ])
  const file = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
    'registry/weimo/image-cutout.tsx',
  )
  assert.deepEqual([...file.getExportedDeclarations().keys()].sort(), [
    'ImageCutout',
    'ImageCutoutProps',
    'ImageCutoutState',
  ])
})

test('只读文档只含格式库、排版和主题，不附带编辑器', () => {
  const item = readRegistry(process.cwd()).items.find((item) => item.name === 'document-view')!
  assert.deepEqual(item.dependencies, ['weimo-wdf@0.1.0'])
  assert.deepEqual(item.files!.map((file) => file.path).sort(), [
    'registry/weimo/_internal/document.module.css',
    'registry/weimo/_internal/theme.css',
    'registry/weimo/document-view.tsx',
  ])
})

test('读写卡片完整组合阅读与按钮，编辑会话只作内部实现', () => {
  const items = readRegistry(process.cwd()).items
  const card = items.find((item) => item.name === 'document-card')!
  const paths = card.files!.map((f) => f.path)
  for (const part of items.filter((item) => ['document-view', 'button'].includes(item.name))) {
    for (const file of part.files!) assert(paths.includes(file.path))
  }
  const file = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
    'registry/weimo/document-card.tsx',
  )
  assert(
    ![...file.getExportedDeclarations().keys()].some((x) => /RichEditor|Bridge|JSONContent/.test(x)),
  )
})

test('新建只扩展读写卡片和进退样式，不重复安装编辑依赖', () => {
  const items = readRegistry(process.cwd()).items
  const composer = items.find((item) => item.name === 'composer')!
  const card = items.find((item) => item.name === 'document-card')!
  assert.deepEqual(composer.dependencies, card.dependencies)
  assert.deepEqual(
    composer.files!.map((file) => file.path).sort(),
    [
      ...card.files!.map((file) => file.path),
      'registry/weimo/composer.tsx',
      'registry/weimo/composer.module.css',
    ].sort(),
  )
  const file = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
    'registry/weimo/composer.tsx',
  )
  assert.deepEqual([...file.getExportedDeclarations().keys()].sort(), [
    'Composer',
    'ComposerProps',
    'WdfDocument',
  ])
})
