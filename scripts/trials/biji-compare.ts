import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const [oldNav, newNav, oldWorkspace, newWorkspace] = process.argv.slice(2)
assert(oldNav && newNav && oldWorkspace && newWorkspace, '请依次传入导航旧、新和编辑旧、新四个报告目录')

type Bounds = { x: number; y: number; width: number; height: number; fontSize: string }
type Report = {
  requests: string[]
  version: string
  js: { requests: number; gzip: number }
  css: { requests: number; gzip: number }
  login?: Bounds
  row?: Bounds
  note?: Bounds
}

function load(directory: string, name: string): Report {
  return JSON.parse(readFileSync(join(directory, name + '.json'), 'utf8'))
}

function api(report: Report) {
  return report.requests.filter((url) => url.includes('/api/')).sort()
}
function resources(report: Report) {
  return [report.js.requests, report.js.gzip, report.css.requests, report.css.gzip].join(' / ')
}

function compare(
  before: string,
  after: string,
  prefix: string,
  key: 'row' | 'login' | 'note' | 'guest',
) {
  for (const browser of ['chromium-desktop', 'chromium-touch', 'webkit-desktop', 'webkit-touch']) {
    const id = prefix + browser
    const a = load(before, id)
    const b = load(after, id)
    assert.equal(a.version, b.version)
    assert.deepEqual(api(b), api(a), id + ' 接口或请求次数发生变化')
    if (key === 'guest') {
      assert.equal(api(b).length, 0)
    } else {
      assert(api(b).length > 0)
      const original = a[key]
      const current = b[key]
      assert(original && current, id + ' 缺少 ' + key)
      for (const prop of ['x', 'width', 'fontSize'] as const)
        assert.equal(current[prop], original[prop], id + ' ' + key + ' ' + prop)
      if (key === 'row' && browser.endsWith('-touch')) {
        assert.equal(original.height, 40)
        assert.equal(current.height, 44)
      } else {
        assert.equal(current.height, original.height)
        assert.equal(current.y, original.y)
      }
    }
    console.log(
      key,
      browser,
      'API',
      api(b).length,
      'JS 请求 / gzip 字节 / CSS 请求 / gzip 字节',
      resources(a),
      '→',
      resources(b),
    )
  }
}

compare(oldNav, newNav, 'me-', 'row')
compare(oldNav, newNav, 'guest-', 'guest')
compare(oldWorkspace, newWorkspace, '', 'login')
compare(oldWorkspace, newWorkspace, 'me-', 'note')
