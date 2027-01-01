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
import { checkOutput } from '../scripts/registry.ts'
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
const names = ['button', 'tree', 'breadcrumb']
const prefix = (id: string) => '/r/' + id + '/'

test('版本化产物复装、切换推荐文档与回退', { timeout: 480_000 }, async (t) => {
  const archive = process.env.WEIMO_ARCHIVE ? resolve(process.env.WEIMO_ARCHIVE) : temporaryDirectory(t)
  const previous = previousSource(t)
  // Use the same packaging tools for both previews. Only the component sources differ.
  for (const file of [
    'site',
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
  const pack = (id: string) =>
    run(source(id), process.execPath, resolve('scripts/snapshot.ts'), id, archive)
  assert.throws(() => snapshotPath(archive, '../1.0.0'))
  const path = (id: string) => snapshotPath(archive, id)
  const dist = (id: string) => join(path(id), 'dist')
  const browser = await openBrowser(t)
  const docs = await browser.newPage()
  async function recommendation(origin: string, id: string) {
    for (const name of names) {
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
      for (const name of ['row', 'retired', 'slider']) {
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
    const items = names.map((name) =>
      deployed ? '@weimo/' + name : origin + prefix(id) + name + '.json',
    )
    await shadcn(host, 'add', ...items, '-y')
    checkInstallation(host, source(id), parts, original, ...names)
    const installed = sourceSnapshot(host)
    assert.equal(installed.size - original.size, 9)
    const locks = packageSnapshot(host)
    await shadcn(host, 'add', ...items, '-y')
    assert.deepEqual(sourceSnapshot(host), installed)
    assert.deepEqual(packageSnapshot(host), locks)
    const sample = (name: string) =>
      readFileSync('site/examples/' + name + '.tsx', 'utf8').replaceAll('../../registry/', '@/parts/')
    put(host, 'src/save.tsx', sample('save'))
    await bundle(
      host,
      parts,
      'import { SaveButton } from "./save"\n' +
        sample('linked').replace('function Example()', 'function Linked()') +
        '\nfunction Example(){ return <><SaveButton/><Linked/></> }',
    )
    const page = await browser.newPage()
    await page.goto(await serve(t, host))
    await page.getByRole('button', { name: '保存笔记' }).click()
    await page.getByRole('button', { name: '已保存' }).waitFor()
    await page.locator('[data-tag="写作/日记"]').click()
    await page.locator('nav').getByRole('button', { name: '写作', exact: true }).click()
    assert.equal(await page.locator('[data-tag="写作"]').getAttribute('aria-current'), 'true')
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
  async function publishRegistry(id: string) {
    const output = join(live, 'r', id)
    const files = verifySnapshot(archive, id)
    mkdirSync(join(live, 'r'), { recursive: true })
    mkdirSync(output)
    cpSync(join(dist(id), 'r', id), output, { recursive: true })
    for (const name of [...names, 'registry']) {
      const route = prefix(id) + name + '.json'
      const response = await fetch(origin + route)
      assert.equal(response.status, 200)
      assert.equal(sha256(new Uint8Array(await response.arrayBuffer())), files[route.slice(1)])
    }
    for (const name of ['row', 'tag-actions', 'tree-state', 'theme', 'retired', 'slider', 'unknown']) {
      assert.equal((await fetch(origin + prefix(id) + name + '.json')).status, 404, name)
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
    assert.equal((await fetch(origin + route)).status, 404)
  }
})
