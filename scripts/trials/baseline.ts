import assert from 'node:assert/strict'
import { hash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import versions from '../../tests/migration/golden/versions.json' with { type: 'json' }

// Opt-in check before a new trial. Normal CI never needs a checkout of either application.
const parent = resolve(process.argv[2] ?? '..')
function check(path: string, digest: string) {
  assert.equal(hash('sha256', readFileSync(path)), digest, path + ' 与阶段 0 不同，请先审查变更')
}
for (const name of ['douban', 'biji'] as const) {
  const root = join(parent, 'weimo-' + name)
  const web = join(root, 'frontend/web')
  const { lock, contracts, versions: packages } = versions.apps[name]
  check(join(name === 'douban' ? web : root, 'pnpm-lock.yaml'), lock)
  for (const [file, sha] of Object.entries(contracts)) check(join(web, 'src', file), sha)
  console.log(name, Object.keys(contracts).length, packages, lock)
}
