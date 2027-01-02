import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const [before = '', after = '', output = ''] = process.argv.slice(2)
const fromPreview = process.argv.includes('--from-preview7')
assert(before && after && output, '请传入原版 dist、迁移版 dist 和新建的记录目录')
mkdirSync(output, { recursive: true })

type Report = {
  requests: string[]
  toggle?: unknown
  js: { requests: number; gzip: number }
  css: { requests: number; gzip: number }
} & Partial<
  Record<
    'row' | 'link' | 'button' | 'card' | 'grid' | 'stats',
    {
      x: number
      y: number
      width: number
      height: number
    }
  >
>

function run(name: string, script: string, dist: string, flags: string[]) {
  const path = join(output, name)
  mkdirSync(path)
  console.log(name)
  execFileSync(process.execPath, [join(import.meta.dirname, script), dist, path, ...flags], {
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  return (id: string): Report => JSON.parse(readFileSync(join(path, id + '.json'), 'utf8'))
}

function api(report: Report) {
  // 保留同一 URL 的重复请求，忽略并发响应引起的顺序差异。
  return report.requests.filter((url) => url.includes('/api/')).sort()
}

const nav = 'douban.ts'
const workspace = 'douban-workspace.ts'
function compare(name: string, script: string, ...flags: string[]) {
  // Both sides of a release upgrade have already migrated, including touch targets.
  const beforeFlags = fromPreview ? [script === nav ? '--one' : '--preview7', ...flags] : flags
  const oldRun = run(name + '-old', script, before, beforeFlags)
  const afterFlags = script === nav ? ['--one', ...flags] : fromPreview ? ['--release', ...flags] : flags
  const newRun = run(name + '-one', script, after, afterFlags)
  for (const id of ['chromium-desktop', 'chromium-touch', 'webkit-desktop', 'webkit-touch']) {
    const a = oldRun(id)
    const b = newRun(id)
    assert(api(a).length > 0)
    assert.deepEqual(api(b), api(a), name + ' ' + id + ' API 请求变化')
    if (fromPreview) {
      assert.equal(b.js.requests, a.js.requests)
      assert.equal(b.css.requests, a.css.requests)
      if (a.card) {
        assert(a.toggle && b.toggle)
        assert.deepEqual(b.toggle, a.toggle, '宿主卡片折叠按钮变化')
      }
    }
    for (const key of ['card', 'grid', 'stats', 'link', 'button', 'row'] as const) {
      const oldBox = a[key]
      if (!oldBox) continue
      const box = b[key]
      assert(box, id + ' 缺少 ' + key)
      const largerTarget = id.endsWith('-touch') && ['link', 'button', 'row'].includes(key)
      assert.equal(box.width, oldBox.width, id + ' ' + key)
      assert.equal(box.x, oldBox.x, id + ' ' + key)
      if (largerTarget) assert.equal(box.height, 44, id + ' ' + key)
      if (fromPreview || !largerTarget) {
        assert.equal(box.height, oldBox.height, id + ' ' + key)
        assert.equal(box.y, oldBox.y, id + ' ' + key)
      }
    }
    const summary = (r: Report) => [r.requests.length, r.js.gzip, r.css.gzip].join(' / ')
    console.log(id, 'API', api(b).length, '总请求 / JS gzip / CSS gzip', summary(a), '→', summary(b))
  }
}

compare('navigation', nav)
compare('list', workspace)
compare('retry', workspace, '--retry-page')
compare('manual', workspace, '--manual')
compare('sync', workspace, '--sync')
// 附加操作会增加业务请求，独立验收，避免计入同路径的网络对照。
run('navigation-extra', nav, after, [
  '--one',
  '--breadcrumb',
  '--rating',
  '--dialog',
  '--welcome',
  '--resize',
])
run('drawer-extra', workspace, after, ['--final', '--retry-page'])
run('notice-extra', workspace, after, ['--final', '--sync'])
