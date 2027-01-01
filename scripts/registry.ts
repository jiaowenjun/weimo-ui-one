import assert from 'node:assert/strict'
import { readFileSync, readdirSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { registrySchema, type Registry } from 'shadcn/schema'
import { checkImports } from './sources.ts'

const source = 'registry/weimo/'
const target = '@components/weimo/'
const theme = source + '_internal/theme.css'

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function onlyKeys(value: object, allowed: string[]) {
  for (const key of Object.keys(value)) assert(allowed.includes(key), '不支持的清单字段 ' + key)
}

export function readRegistry(cwd: string): Registry {
  const root = realpathSync(cwd)
  const raw = readJson(join(root, 'registry.json'))
  const registry = registrySchema.parse(raw)
  assert.deepEqual(registry, raw, '清单包含未识别字段或缺少 items')
  onlyKeys(registry, ['$schema', 'name', 'homepage', 'items'])
  const names = new Set<string>()
  const targets = new Map<string, string>()
  for (const item of registry.items) {
    onlyKeys(item, ['name', 'type', 'title', 'description', 'dependencies', 'files'])
    assert.equal(item.type, 'registry:component', '只能发布成品')
    assert.match(item.name, /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
    assert(!names.has(item.name) && item.name !== 'registry', '重名 ' + item.name)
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
        'site-bar',
        'tree-state',
        'tag-actions',
        'theme',
      ].includes(item.name),
      '私有名称 ' + item.name,
    )
    names.add(item.name)
    const entry = source + item.name + '.tsx'
    // A composed item can include another complete public component. Every file
    // must keep the original type and target, including the component's own CSS.
    const included = new Map<string, NonNullable<typeof item.files>[number]>()
    for (const file of item.files ?? []) {
      if (file.type !== 'registry:component' || file.path === entry) continue
      const dependency = registry.items.find((other) => file.path === source + other.name + '.tsx')
      assert(dependency, '未知成品 ' + file.path)
      for (const part of dependency.files ?? []) included.set(part.path, part)
    }
    const paths = new Set<string>()
    for (const file of item.files ?? []) {
      onlyKeys(file, ['type', 'path', 'target'])
      assert(file.target, '缺少 target ' + file.path)
      const key = file.target.toLowerCase()
      const previous = targets.get(key)
      assert(!previous || previous === file.path, '目标冲突 ' + file.target)
      targets.set(key, file.path)
      assert(!paths.has(file.path), '重复文件 ' + file.path)
      assert.match(
        file.path,
        /^registry\/weimo\/(?:_internal\/)?[a-z0-9-]+(?:\.module)?\.(?:tsx?|css|svg)$/,
      )
      assert(
        file.path === entry ||
          file.path === source + item.name + '.module.css' ||
          file.path.startsWith(source + '_internal/') ||
          included.has(file.path),
        '越界或引用其他入口 ' + file.path,
      )
      assert.equal(file.target, target + file.path.slice(source.length), '安装目标错误 ' + file.path)
      assert.equal(
        file.type,
        file.path === entry ? 'registry:component' : (included.get(file.path)?.type ?? 'registry:file'),
      )
      paths.add(file.path)
    }
    for (const part of included.keys()) assert(paths.has(part), '缺少组合文件 ' + part)
    assert(paths.has(entry) && paths.has(theme), item.name + ' 缺少入口或共享主题')
    const packages = new Set<string>()
    for (const specifier of item.dependencies ?? []) {
      const match = /^((?:@[a-z0-9.-]+\/)?[a-z0-9.-]+)@\d+\.\d+\.\d+$/.exec(specifier)
      assert(match?.[1], '依赖须注明验证版本 ' + specifier)
      assert(!packages.has(match[1]), '重复依赖 ' + specifier)
      packages.add(match[1])
    }
    checkImports(root, entry, paths, packages)
  }
  return registry
}

// Compare the actual files, including stale entries that no longer appear in the index.
export function checkOutput(root: string, output: string, registry = readRegistry(root)) {
  const expected = ['registry.json', ...registry.items.map((item) => item.name + '.json')]
  const actual = readdirSync(output, { withFileTypes: true })
  assert(
    actual.every((file) => file.isFile()),
    '产物包含非文件条目',
  )
  assert.deepEqual(actual.map((file) => file.name).sort(), expected.sort(), '产物文件集合与清单不符')
  assert.deepEqual(readJson(join(output, 'registry.json')), registry, '发布索引与源码清单不符')
  for (const item of registry.items) {
    const files = item.files!.map((file) => ({
      ...file,
      content: readFileSync(join(root, file.path), 'utf8'),
    }))
    assert.deepEqual(
      readJson(join(output, item.name + '.json')),
      {
        $schema: 'https://ui.shadcn.com/schema/registry-item.json',
        ...item,
        files,
      },
      '条目与源码不符 ' + item.name,
    )
  }
}
