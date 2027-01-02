import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { build } from 'vite'
import pkg from '../package.json' with { type: 'json' }
import { compileRegistry } from './build-registry.ts'

export function sha256(data: Uint8Array) {
  return createHash('sha256').update(data).digest('hex')
}

export function inventory(root: string): Record<string, string> {
  const entries = readdirSync(root, { recursive: true, withFileTypes: true })
  const files: [string, string][] = []
  for (const entry of entries) {
    if (entry.isDirectory()) continue
    assert(entry.isFile(), '快照不能包含链接或特殊文件')
    const path = join(entry.parentPath, entry.name)
    files.push([relative(root, path).split(sep).join('/'), sha256(readFileSync(path))])
  }
  return Object.fromEntries(files.sort(([a], [b]) => (a < b ? -1 : a === b ? 0 : 1)))
}

function revision() {
  if (!existsSync('.git')) return null
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  return git('status', '--porcelain') ? null : git('rev-parse', 'HEAD')
}

export function snapshotPath(parent: string, version: string) {
  assert.match(version, /^\d+\.\d+\.\d+(?:-preview\.\d+)?$/, '版本格式应为 x.y.z 或 x.y.z-preview.n')
  return resolve(parent, version)
}

export function verifySnapshot(parent: string, version: string) {
  const path = snapshotPath(parent, version)
  const manifest = JSON.parse(readFileSync(join(path, 'manifest.json'), 'utf8'))
  assert.equal(manifest.version, version)
  const files = inventory(join(path, 'dist'))
  assert.deepEqual(files, manifest.files, '快照文件或内容有变化')
  return files
}

async function snapshot(parent: string, version: string) {
  const path = snapshotPath(parent, version)
  const revisionId = revision()
  mkdirSync(parent, { recursive: true })
  // Reserve the version exclusively. A failed build is never a deployable snapshot.
  mkdirSync(path)
  const dist = join(path, 'dist')
  const prefix = '/r/' + version + '/'
  const homepage = new URL(JSON.parse(readFileSync('registry.json', 'utf8')).homepage)
  const base = version.includes('-preview.') ? '/' : homepage.pathname
  assert(/^\/(?:[a-z0-9-]+\/)*$/.test(base), '文档路径应以斜杠结尾')
  if (!version.includes('-preview.')) {
    assert.equal(homepage.protocol, 'https:')
    assert.equal(homepage.href, homepage.origin + base)
    assert(!homepage.hostname.endsWith('.invalid'), '需要正式首页')
  }
  await build({
    base,
    publicDir: false,
    define: { 'import.meta.env.WEIMO_REGISTRY_PATH': JSON.stringify(prefix) },
    build: { outDir: dist, emptyOutDir: false },
  })
  const output = join(dist, 'r', version)
  mkdirSync(output, { recursive: true })
  const { items } = await compileRegistry(process.cwd(), output)
  const manifest = {
    version,
    base,
    revision: revisionId,
    shadcn: pkg.devDependencies.shadcn,
    lock: sha256(readFileSync('pnpm-lock.yaml')),
    dependencies: Object.fromEntries(items.map((item) => [item.name, item.dependencies ?? []])),
    files: inventory(dist),
  }
  writeFileSync(join(path, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' })
}

if (import.meta.main) {
  const [version, parent, option] = process.argv.slice(2)
  assert(
    version && parent && (!option || option === '--check'),
    '用法 pnpm snapshot <版本> <归档目录> [--check]',
  )
  if (!option) await snapshot(parent, version)
  verifySnapshot(parent, version)
  console.log('快照校验通过 · ' + snapshotPath(parent, version))
}
