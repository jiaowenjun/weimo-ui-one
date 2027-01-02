import assert from 'node:assert/strict'
import type { Page } from 'playwright'
import { sha256 } from '../../scripts/snapshot.ts'
import { missingEntries } from '../consumer/delivery.ts'
import type { Snapshot } from './site.ts'

const immutable = 'public, max-age=31536000, immutable'
const fetchPath = (path: string, tag?: string) =>
  fetch(path, { headers: { Connection: 'close', ...(tag ? { 'If-None-Match': tag } : {}) } })

export async function missing(path: string) {
  const response = await fetchPath(path)
  assert.equal(response.status, 404, path)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(await response.text(), '')
}

export async function checkFiles(snapshot: Snapshot, preview = false) {
  for (const [path, hash] of Object.entries(snapshot.files)) {
    const response = await fetchPath(snapshot.url + '/' + path)
    assert.equal(response.status, 200, path)
    const registry = path.startsWith('r/')
    assert.equal(
      response.headers.get('cache-control'),
      preview ? 'no-store' : registry ? immutable : 'no-cache',
      path,
    )
    if (registry) assert.match(response.headers.get('content-type')!, /^application\/json/)
    assert.equal(sha256(new Uint8Array(await response.arrayBuffer())), hash, path)
  }
}

export async function checkRegistry(snapshot: Snapshot) {
  for (const path of snapshot.registry.keys()) {
    const response = await fetchPath(snapshot.url + path)
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get('cache-control'), immutable, path)
    const hash = snapshot.files[path.slice(1)]
    assert.equal(sha256(new Uint8Array(await response.arrayBuffer())), hash, path)
    const cached = await fetchPath(snapshot.url + path, '"' + hash + '"')
    assert.equal(cached.status, 304)
    assert.equal(cached.headers.get('cache-control'), immutable)
  }
}

export function* privatePaths(snapshot: Snapshot) {
  for (const name of [...missingEntries, '_internal/theme', 'agent', 'ocr'])
    yield snapshot.prefix + name + '.json'
  for (const path of [
    '/r/button.json',
    '/r/registry.json',
    '/manifest.json',
    '/package.json',
    '/registry/weimo/menu.tsx',
    '/components/unknown/',
    '/components/row/',
  ])
    yield path
}

export async function checkPrivate(snapshot: Snapshot) {
  for (const path of privatePaths(snapshot)) await missing(snapshot.url + path)
}

export async function checkHome(page: Page, snapshot: Snapshot, previous?: Snapshot) {
  const response = await page.goto(snapshot.url + '/')
  assert(response?.ok())
  const catalog = JSON.parse(snapshot.registry.get(snapshot.prefix + 'registry.json')!.toString())
  const names: string[] = catalog.items.map((i: { name: string }) => i.name)
  await page.locator('.command').waitFor({ state: 'attached' })
  assert.equal(page.url(), snapshot.url + '/components/' + names[0] + '/')
  const links = page.locator(`nav a[href^="${snapshot.mount}/components/"]`)
  assert.deepEqual(
    await links.evaluateAll((els) => els.map((el) => el.getAttribute('href'))),
    names.map((name) => snapshot.mount + '/components/' + name + '/'),
  )
  assert(
    (await page.locator('.command').textContent())?.endsWith(
      snapshot.url + snapshot.prefix + names[0] + '.json',
    ),
  )
  if (previous) {
    const prior = '"' + previous.files['index.html'] + '"'
    const current = await fetchPath(snapshot.url + '/', prior)
    assert.equal(current.status, 200)
    assert.equal(current.headers.get('cache-control'), 'no-cache')
    assert.equal(sha256(new Uint8Array(await current.arrayBuffer())), snapshot.files['index.html'])
    assert.equal((await fetchPath(snapshot.url + '/', current.headers.get('etag')!)).status, 304)
  }
}
