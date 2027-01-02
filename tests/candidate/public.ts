import assert from 'node:assert/strict'
import { test } from 'node:test'
import catalog from '../../registry.json' with { type: 'json' }
import { sha256 } from '../../scripts/snapshot.ts'
import { openBrowser } from '../browser.ts'
import { deliveryChecks } from '../consumer/delivery.ts'
import { checkHome, privatePaths } from './routes.ts'
import { load } from './site.ts'

const [phase, folder] = process.argv.slice(2)
assert(
  folder && (phase === 'registry' || phase === 'docs'),
  '用法 node tests/candidate/public.ts registry|docs <版本目录>',
)
const snapshot = load(folder, process.cwd())
const home = new URL(catalog.homepage)
assert.equal(home.protocol, 'https:')
assert.equal(home.pathname, snapshot.mount + '/')
const url = home.origin + snapshot.mount
const { version, files } = snapshot
assert.match(version, /^\d+\.\d+\.\d+$/)
const immutable = 'public, max-age=31536000, immutable'

test('公网静态文件逐项核对响应、缓存和摘要', { timeout: 240000 }, async (t) => {
  let checked = 0
  for (const [path, hash] of Object.entries(files)) {
    const json = path.startsWith('r/')
    if (phase === 'registry' && !json) continue
    const cache = json || path.startsWith('assets/') ? immutable : 'no-cache'
    const endpoint = url + '/' + path
    const response = await fetch(endpoint, { redirect: 'error' })
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get('cache-control'), cache, path)
    if (json) assert.match(response.headers.get('content-type')!, /^application\/json/)
    assert.equal(sha256(new Uint8Array(await response.arrayBuffer())), hash, path)
    const tag = response.headers.get('etag')
    assert(tag, path)
    const conditional = await fetch(endpoint, { redirect: 'error', headers: { 'If-None-Match': tag } })
    assert.equal(conditional.status, 304, path)
    assert.equal(conditional.headers.get('cache-control'), cache, path)
    checked++
  }
  assert.equal(checked, phase === 'registry' ? catalog.items.length + 1 : Object.keys(files).length)
  t.diagnostic(checked + ' 份文件匹配清单')
  for (const path of privatePaths(snapshot)) {
    const response = await fetch(url + path, { redirect: 'error' })
    assert.equal(response.status, 404, path)
    assert.equal(response.headers.get('cache-control'), 'no-store', path)
    assert.equal(await response.text(), 'Not found\n', path)
  }
})

test('公网版本复装或文档切换验收', { timeout: 480000 }, async (t) => {
  const { recommendation, install } = await deliveryChecks(t, process.cwd(), '', version)
  if (phase === 'registry') {
    await install(url, version, false)
    await install(url, version, true)
    return
  }
  const browser = await openBrowser(t)
  await checkHome(await browser.newPage(), { ...snapshot, url })
  await recommendation(url, version)
})
