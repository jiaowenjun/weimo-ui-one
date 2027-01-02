import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { sha256, verifySnapshot } from '../../scripts/snapshot.ts'
import { checkOutput } from '../../scripts/registry.ts'
import pkg from '../../package.json' with { type: 'json' }

const origin = 'http://127.0.0.1:4178'
const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript'],
  ['.css', 'text/css'],
  ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'],
])

// Only serve bytes verified against a frozen manifest. No workspace paths or SPA fallback.
export function load(folder: string, source: string) {
  const dir = resolve(folder)
  const version = basename(dir)
  const files = verifySnapshot(dirname(dir), version)
  const root = join(dir, 'dist')
  const prefix = '/r/' + version + '/'
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))
  assert.match(manifest.revision ?? '', /^[0-9a-f]{40}$/)
  assert.equal(manifest.shadcn, pkg.devDependencies.shadcn)
  assert.equal(manifest.lock, sha256(readFileSync(join(source, 'pnpm-lock.yaml'))))
  checkOutput(source, join(root, 'r', version))
  const docs = new Map<string, Buffer>()
  const registry = new Map<string, Buffer>()
  for (const [path, hash] of Object.entries(files)) {
    const data = readFileSync(join(root, path))
    assert.equal(sha256(data), hash)
    assert(types.has(extname(path)), path)
    if (path.startsWith('r/')) {
      assert(('/' + path).startsWith(prefix))
      registry.set('/' + path, data)
    } else docs.set('/' + path, data)
  }
  // Archived previews before the first public release were served at the root.
  const base = manifest.base ?? '/'
  assert.match(base, /^\/(?:[a-z0-9-]+\/)*$/)
  const mount = String(base).slice(0, -1)
  return { version, prefix, files, docs, registry, mount, url: origin + mount }
}

export type Snapshot = ReturnType<typeof load>

export async function listen(initial: Snapshot, mode: 'preview' | 'deployment') {
  const versions = new Map([[initial.version, initial]])
  let current = initial
  const server = createServer((req, res) => {
    let path = req.url!.split('?')[0]!
    if (path.endsWith('/')) path += 'index.html'
    const api = [...versions.values()].find((v) => path.startsWith(v.mount + v.prefix))
    const data = api
      ? api.registry.get(path.slice(api.mount.length))
      : path.startsWith(current.mount + '/') && current.docs.get(path.slice(current.mount.length))
    if (!data || (req.method !== 'GET' && req.method !== 'HEAD')) {
      res.writeHead(404, { 'Cache-Control': 'no-store' }).end()
      return
    }
    const tag = '"' + sha256(data) + '"'
    res.setHeader('ETag', tag)
    res.setHeader(
      'Cache-Control',
      mode === 'preview' ? 'no-store' : api ? 'public, max-age=31536000, immutable' : 'no-cache',
    )
    if (req.headers['if-none-match'] === tag) {
      res.writeHead(304).end()
      return
    }
    res.writeHead(200, { 'Content-Type': types.get(extname(path))!, 'Content-Length': data.byteLength })
    res.end(data)
  })
  server.listen(4178, '127.0.0.1')
  await once(server, 'listening')
  return {
    publish(next: Snapshot) {
      assert.equal(mode, 'deployment')
      assert(!versions.has(next.version), '版本路径已存在')
      versions.set(next.version, next)
    },
    recommend(next: Snapshot) {
      assert(versions.get(next.version) === next, '只允许推荐已部署的同一份快照')
      current = next
    },
    async close() {
      const closed = once(server, 'close')
      server.close()
      server.closeAllConnections()
      await closed
    },
  }
}
