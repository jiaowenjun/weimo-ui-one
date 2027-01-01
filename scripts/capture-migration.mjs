// Explicit, local-only capture. Never invoked by the build or CI. Review outputs before copying them.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from 'node:fs'
import { basename, join, resolve } from 'node:path'

const workspace = resolve(import.meta.dirname, '../..')
const input = process.argv[2]
assert(input, '传入仓库外的新目录，参考 docs/migration-baseline.md')
const dir = realpathSync(input)
assert(!dir.startsWith(realpathSync(resolve(import.meta.dirname, '..')) + '/'))
assert(
  readdirSync(dir).every((file) => file === 'tarballs'),
  '只允许新目录或包含 tarballs 的目录',
)
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const copy = (src, dest) =>
  cpSync(src, join(dir, dest), {
    recursive: true,
    filter: (p) => !basename(p).startsWith('._') && basename(p) !== '.DS_Store',
  })
const save = (file, data) => writeFileSync(join(dir, file), JSON.stringify(data, null, 2) + '\n')
const inventory = { packages: {}, apps: {} }
const packages = join(workspace, 'weimo-ui/packages')
const core = join(packages, 'weimo-ui-core')
for (const name of ['core', 'tagtree']) {
  const path = join(packages, 'weimo-ui-' + name)
  for (const file of ['src', 'dist', 'test', 'package.json', 'LICENSE'])
    copy(join(path, file), 'source/' + name + '/' + file)
  copy(join(workspace, 'weimo-ui/pages-dist', name), 'pages/weimo-ui/' + name)
  inventory.packages[name] = JSON.parse(readFileSync(join(path, 'package.json'))).version
}
copy(join(core, 'site/public/r'), 'source/core/registry')
copy(join(workspace, 'weimo-ui/pnpm-lock.yaml'), 'source/pnpm-lock.yaml')
const archive = join(dir, 'tarballs')
mkdirSync(archive, { recursive: true })
for (const [name, repo, app, lock] of [
  ['biji', 'weimo-biji', 'frontend/web', 'pnpm-lock.yaml'],
  ['douban', 'weimo-douban', 'frontend/web', 'frontend/web/pnpm-lock.yaml'],
  ['home', 'weimo', 'weimo-home/frontend/web', 'pnpm-lock.yaml'],
]) {
  const root = join(workspace, repo, app)
  const file = join(workspace, repo, lock)
  const lockfile = readFileSync(file, 'utf8')
  copy(file, 'source/' + name + '/pnpm-lock.yaml')
  copy(join(root, 'package.json'), 'source/' + name + '/package.json')
  copy(join(root, 'dist'), name === 'home' ? 'pages' : 'pages/' + name)
  const imports = new Set()
  const contracts = {}
  for (const path of readdirSync(join(root, 'src'), { recursive: true }).sort()) {
    if (!/\.(?:tsx?|css)$/.test(path) || basename(path).startsWith('._')) continue
    const source = readFileSync(join(root, 'src', path), 'utf8')
    const refs = [...source.matchAll(/["'](weimo-ui-(?:core|tagtree)\/[^"']+)["']/g)]
    for (const m of refs) imports.add(m[1])
    if (refs.length || /\.(?:text-button|coss-dialog__)|--tag-tree-/.test(source))
      contracts[path] = sha(join(root, 'src', path))
  }
  const versions = {}
  for (const pkg of ['weimo-ui-core', 'weimo-ui-tagtree']) {
    const matches = [
      ...lockfile.matchAll(
        new RegExp('^      ' + pkg + ':\\n        specifier: .*\\n        version: ([0-9.]+)', 'gm'),
      ),
    ]
    if (!matches.length) continue
    const version = matches[0][1]
    assert(matches.every((m) => m[1] === version))
    const integrity = lockfile
      .split('  ' + pkg + '@' + version + ':\n    resolution: {integrity: ')[1]
      ?.split('}')[0]
    assert(integrity)
    const tgz = pkg + '-' + version + '.tgz'
    if (!existsSync(join(archive, tgz)))
      execFileSync(
        'npm',
        ['pack', 'https://registry.npmjs.org/' + pkg + '/-/' + tgz, '--ignore-scripts', '--silent'],
        { cwd: archive },
      )
    const actual =
      'sha512-' +
      createHash('sha512')
        .update(readFileSync(join(archive, tgz)))
        .digest('base64')
    assert.equal(actual, integrity, pkg + ' 校验失败')
    versions[pkg] = version
    const dest = join(dir, 'cases', name, 'node_modules', pkg)
    mkdirSync(dest, { recursive: true })
    execFileSync('tar', ['-xzf', join(archive, tgz), '-C', dest, '--strip-components=1'])
  }
  inventory.apps[name] = { versions, lock: sha(file), imports: [...imports].sort(), contracts }
}
const source = join(dir, 'source')
const files = [
  'core/registry/slider.json',
  'core/registry/frosted-icon-button.json',
  'core/src/components/controls/slider/slider.tsx',
  'core/src/components/controls/slider/slider.css',
  'tagtree/src/components/tag-tree/tag-tree.tsx',
  'tagtree/src/components/tag-tree/use-tag-tree.ts',
]
inventory.sources = Object.fromEntries(files.map((f) => [f, sha(join(source, f))]))
save('versions.json', inventory)
console.log('已核验并保存工作区与三个应用的锁定版本')
