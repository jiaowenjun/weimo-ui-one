import assert from 'node:assert/strict'
import { appendFileSync, cpSync, mkdirSync, readdirSync, rmSync, symlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { buildRegistry } from '../scripts/build-registry.ts'
import { checkOutput } from '../scripts/registry.ts'
import { inventory, sha256, snapshotPath, verifySnapshot } from '../scripts/snapshot.ts'
import { openBrowser, serve } from './browser.ts'
import { makeFixture, previousSource, temporaryDirectory } from './consumer/fixture.ts'
import { run } from './consumer/host.ts'
import { deliveryChecks, missingEntries } from './consumer/delivery.ts'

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
  const { source, publicNames, prefix, recommendation, install } = await deliveryChecks(
    t,
    previous,
    first,
    second,
  )
  const pack = (id: string) =>
    run(source(id), process.execPath, resolve('scripts/snapshot.ts'), id, archive)
  assert.throws(() => snapshotPath(archive, '../1.0.0'))
  const path = (id: string) => snapshotPath(archive, id)
  const dist = (id: string) => join(path(id), 'dist')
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
    for (const name of [...absent, ...missingEntries]) {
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

test('正式快照在独立子路径中提供目录、联动页面、内嵌预览和版本命令', async (t) => {
  const archive = temporaryDirectory(t)
  const version = '0.1.0'
  await run(process.cwd(), process.execPath, resolve('scripts/snapshot.ts'), version, archive)
  const source = snapshotPath(archive, version)
  const root = temporaryDirectory(t)
  cpSync(join(source, 'dist'), join(root, 'dist/one'), { recursive: true })
  const origin = await serve(t, root)
  const site = origin + '/one'
  const registry = site + '/r/' + version + '/'
  const index = await (await fetch(registry + 'registry.json')).json()
  assert.equal(index.homepage, 'https://weimo.ink/one/')
  assert.equal((await fetch(origin + '/r/' + version + '/button.json')).status, 404)
  assert.equal((await fetch(site + '/r/button.json')).status, 404)
  const page = await (await openBrowser(t)).newPage()
  page.setDefaultTimeout(10000)
  const escaped: string[] = []
  page.on('request', (request) => {
    if (request.url().startsWith(origin + '/') && !request.url().startsWith(site + '/'))
      escaped.push(request.url())
  })
  await page.goto(site + '/?test=1#examples')
  await page.locator('.command').waitFor({ state: 'attached' })
  assert.equal(page.url(), site + '/components/button/?test=1#examples')
  assert((await page.locator('.command').textContent())?.endsWith(registry + 'button.json'))
  assert.equal(await page.locator('nav a[href^="/one/components/"]').count(), index.items.length)
  await page.goto(site + '/guide/')
  await page.locator('pre').first().waitFor({ state: 'attached' })
  assert(
    (await page.locator('pre').allTextContents()).some((text) =>
      text.includes(registry + '{name}.json'),
    ),
  )
  for (const [from, to] of [
    ['tree', 'breadcrumb'],
    ['breadcrumb', 'tree'],
  ]) {
    await page.goto(site + '/components/' + from + '/#examples')
    await page.getByRole('button', { name: '路径联动', exact: true }).click()
    await page.locator(`main a[href="/one/components/${to}/"]`).click()
    await page.waitForURL(site + '/components/' + to + '/')
  }
  await page.goto(site + '/components/mini-site/')
  await page
    .frameLocator('iframe[src="/one/site/preview.html?mini"]')
    .locator('body > #root > *')
    .first()
    .waitFor({ state: 'attached' })
  await page.locator('nav a[href^="/one/docs/theme-preview.html"]').first().click()
  await page.locator('.wordmark').click()
  await page.waitForURL(site + '/components/button/')
  assert.deepEqual(escaped, [])
})
