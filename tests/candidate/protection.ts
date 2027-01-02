import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { TestContext } from 'node:test'
import { openBrowser, serve } from '../browser.ts'
import { temporaryDirectory } from '../consumer/fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  packageSnapshot,
  run,
  shadcn,
  sourceSnapshot,
} from '../consumer/host.ts'
import { origin, type Snapshot } from './site.ts'

export async function checkProtection(t: TestContext, previous: string, old: Snapshot, next: Snapshot) {
  const host = temporaryDirectory(t)
  const parts = await createHost(host, 'minimal', origin, old.prefix)
  const changes = new Map([
    ['card', 'card.module.css'],
    ['heatmap', 'heatmap.module.css'],
    ['stats', 'stats.module.css'],
    ['menu', 'menu.tsx'],
    ['image-viewer', 'menu.tsx'],
    ['image-uploader', 'menu.tsx'],
  ])
  const names = [...changes.keys()]
  const files = new Set([...changes.values(), '_internal/theme.css'])
  const local = (path: string) => 'src/' + parts + '/weimo/' + path
  const url = (name: string) => origin + next.prefix + name + '.json'
  const tracked = ['src', 'components.json', 'package.json', 'package-lock.json']
  const git = (...args: string[]) =>
    run(
      host,
      'git',
      '-c',
      'user.name=Preview',
      '-c',
      'user.email=preview@example.invalid',
      '-c',
      'commit.gpgSign=false',
      ...args,
    )
  const save = async (message: string) => {
    await git('add', '--', ...tracked)
    await git('commit', '-m', message)
  }
  const demo = readFileSync('site/examples/menu.tsx', 'utf8').replace(
    '../../registry/weimo/',
    '@/' + parts + '/weimo/',
  )
  const browser = await openBrowser(t)
  async function operate() {
    await bundle(host, parts, demo)
    const page = await browser.newPage()
    await page.goto(await serve(t, host))
    await page.getByRole('button', { name: '笔记命令' }).press('Enter')
    await page.getByRole('menuitem', { name: '编辑笔记' }).click()
    await page.getByText('正在编辑').waitFor()
    await page.close()
  }
  await git('init', '-q')
  const before = sourceSnapshot(host)
  await shadcn(host, 'add', ...names.map((name) => '@weimo/' + name), '-y')
  checkInstallation(host, previous, parts, before, ...names)
  await operate()
  await save('clean archived install')
  const clean = sourceSnapshot(host)
  const lock = packageSnapshot(host)
  const marker = (path: string) => 'local-note-' + path.replaceAll('/', '-')
  function customize() {
    for (const path of files) appendFileSync(join(host, local(path)), '\n/* ' + marker(path) + ' */\n')
  }
  customize()
  await save('keep user edits')
  const customized = sourceSnapshot(host)
  for (const [name, path] of [...changes, ['menu', '_internal/theme.css'] as const]) {
    const file = local(path)
    const plan = await shadcn(host, 'add', url(name), '--dry-run')
    assert(plan.includes(file), plan)
    const diff = await shadcn(host, 'add', url(name), '--diff', file)
    assert(diff.includes(marker(path)), diff)
    assert.deepEqual(sourceSnapshot(host), customized)
    assert.deepEqual(packageSnapshot(host), lock)
  }
  // Restore the byte-verified clean fixture before exercising overwrite.
  // The modified copy remains committed and is restored at the end.
  await git('restore', '--source=HEAD~1', '--worktree', '--', ...tracked)
  assert.deepEqual(sourceSnapshot(host), clean)
  assert.deepEqual(packageSnapshot(host), lock)
  await shadcn(host, 'add', ...names.map(url), '-y', '--overwrite')
  checkInstallation(host, process.cwd(), parts, clean, ...names)
  const updated = sourceSnapshot(host)
  assert.deepEqual(
    new Set([...clean].filter(([path, hash]) => updated.get(path) !== hash).map(([path]) => path)),
    new Set([...changes.values()].map(local)),
  )
  customize()
  await operate()
  for (const path of files) assert(readFileSync(join(host, local(path)), 'utf8').includes(marker(path)))
  await git('restore', '--source=HEAD', '--worktree', '--', ...tracked)
  await run(host, 'npm', 'ci', '--include=dev')
  await operate()
  assert.deepEqual(sourceSnapshot(host), customized)
  assert.deepEqual(packageSnapshot(host), lock)
}
