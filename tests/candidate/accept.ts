import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openBrowser } from '../browser.ts'
import { deliveryChecks } from '../consumer/delivery.ts'
import { checkProtection } from './protection.ts'
import { checkFiles, checkHome, checkPrivate, checkRegistry, missing } from './routes.ts'
import { listen, load } from './site.ts'

const [candidate, baseline, source] = process.argv.slice(2)
assert(
  candidate && baseline && source,
  '用法 node tests/candidate/accept.ts <候选目录> <回退目录> <回退源码>',
)
const next = load(candidate, process.cwd())
const old = load(baseline, source)
assert.notEqual(next.version, old.version)

test('候选预览 · 独立站点、清单、全部静态文件与拒绝路径', async (t) => {
  const site = await listen(next, 'preview')
  t.after(() => site.close())
  const browser = await openBrowser(t)
  await checkHome(await browser.newPage(), next)
  await checkFiles(next, true)
  await checkPrivate(next)
  await missing(old.url + old.prefix + 'button.json')
})

test('隔离部署 · 实装后切换、验证缓存、回切后复装', { timeout: 480000 }, async (t) => {
  const site = await listen(old, 'deployment')
  t.after(() => site.close())
  const { recommendation, install } = await deliveryChecks(t, source, old.version, next.version)
  const page = await (await openBrowser(t)).newPage()
  await checkHome(page, old)
  await checkFiles(old)
  await checkPrivate(old)
  await checkRegistry(old)
  const menu = next.mount + next.prefix + 'menu.json'
  await missing(next.url + next.prefix + 'menu.json')
  const read = () =>
    page.evaluate(async (path) => {
      const response = await fetch(path)
      return [response.status, await response.text()]
    }, menu)
  assert.deepEqual(await read(), [404, ''])
  assert.throws(() => site.recommend(next), /只允许推荐已部署的同一份快照/)
  site.publish(next)
  assert.throws(() => site.publish(next), /版本路径已存在/)
  await checkRegistry(next)
  await checkPrivate(next)
  const expected = [200, next.registry.get(menu)!.toString()]
  assert.deepEqual(await read(), expected)
  await recommendation(old.url, old.version)
  t.diagnostic('新条目可用，原文档仍推荐 ' + old.version)
  await install(next.url, next.version, true)
  t.diagnostic('候选已从版本地址复装并通过宿主交互')
  site.recommend(next)
  await checkHome(page, next, old)
  await checkFiles(next)
  await recommendation(next.url, next.version)
  await checkRegistry(old)
  site.recommend(old)
  await checkHome(page, old, next)
  await recommendation(old.url, old.version)
  await checkFiles(old)
  await checkRegistry(next)
  await page.context().setOffline(true)
  try {
    assert.deepEqual(await read(), expected)
  } finally {
    await page.context().setOffline(false)
  }
  await install(old.url, old.version, true)
  t.diagnostic('文档、命名空间和旧版复装均已回切，两版 JSON 各自可读')
})

test('宿主定制 · 六个条目、共享源码、差异保护与 Git 回退', { timeout: 300000 }, async (t) => {
  const site = await listen(old, 'deployment')
  t.after(() => site.close())
  site.publish(next)
  await checkProtection(t, source, old, next)
})
