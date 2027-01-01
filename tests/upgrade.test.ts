import assert from 'node:assert/strict'
import { appendFileSync, cpSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildRegistry } from '../scripts/build-registry.ts'
import { openBrowser, serve } from './browser.ts'
import { put, temporaryDirectory } from './consumer/fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  packageSnapshot,
  run,
  shadcn,
  sourceSnapshot,
} from './consumer/host.ts'

const button = readFileSync('site/examples/save.tsx', 'utf8').replace('../../registry/', '@/parts/')
const example = (tree: boolean) =>
  button +
  (tree
    ? `
import { TagTree } from '@/parts/weimo/tree'
function Example() {
  const [tag, setTag] = useState('')
  return <><SaveButton/><TagTree label="筛选" nodes={[{ tag: '写作' }]} onSelect={setTag}/><output>{tag}</output></>
}`
    : '\nconst Example = SaveButton')

test('预览版双向混装、定制保护与宿主 Git 回退', { timeout: 360_000 }, async (t) => {
  const previous = temporaryDirectory(t)
  const source = process.env.WEIMO_PREVIOUS
  for (const path of ['registry', 'registry.json']) {
    cpSync(join(source ?? '.', path), join(previous, path), { recursive: true })
  }
  // A shallow checkout can still exercise a distinct, compatible earlier implementation.
  if (!source) {
    appendFileSync(join(previous, 'registry/weimo/tree.module.css'), '\n/* previous preview */\n')
    appendFileSync(join(previous, 'registry/weimo/button.tsx'), '\n// previous preview\n')
  }
  const old = await serve(t, previous)
  await buildRegistry(previous)
  const current = await serve(t, process.cwd())
  const browser = await openBrowser(t)
  for (const first of ['button', 'tree']) {
    const host = temporaryDirectory(t)
    const parts = await createHost(host, 'minimal', old)
    const add = (...names: string[]) => shadcn(host, 'add', ...names.map((n) => '@weimo/' + n), '-y')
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
    const tracked = ['src', 'components.json', 'package.json', 'package-lock.json']
    async function commit(message: string) {
      await git('add', '--', ...tracked)
      await git('commit', '-m', message)
    }
    async function operate(tree: boolean) {
      await bundle(host, parts, example(tree))
      const page = await browser.newPage()
      await page.goto(await serve(t, host))
      const save = page.getByRole('button', { name: '保存笔记' })
      const color = await save.evaluate((el) => getComputedStyle(el).backgroundColor)
      await page.locator('body').evaluate((el) => (el.dataset.wmBrand = 'blue'))
      assert.notEqual(await save.evaluate((el) => getComputedStyle(el).backgroundColor), color)
      await save.click()
      await page.getByRole('button', { name: '已保存' }).waitFor()
      if (tree) {
        await page.getByRole('button', { name: '写作' }).click()
        assert.equal(await page.locator('output').innerText(), '写作')
      }
      await page.close()
    }

    await git('init', '-q')
    const initial = sourceSnapshot(host)
    await add(first)
    checkInstallation(host, previous, parts, initial, first)
    if (first === 'button') await operate(false)
    await commit('previous')
    const original = sourceSnapshot(host)
    const locks = packageSnapshot(host)
    const config = JSON.parse(readFileSync(join(host, 'components.json'), 'utf8'))
    config.registries['@weimo'] = current + '/r/{name}.json'
    put(host, 'components.json', config)
    const second = first === 'button' ? 'tree' : 'button'
    const before = sourceSnapshot(host)
    await add(second)
    checkInstallation(host, process.cwd(), parts, before, second)
    assert.equal(sourceSnapshot(host).size - initial.size, 7)
    await operate(true)
    const merged = sourceSnapshot(host)
    const packages = packageSnapshot(host)
    await add(second)
    assert.deepEqual(sourceSnapshot(host), merged)
    assert.deepEqual(packageSnapshot(host), packages)

    if (first === 'button') {
      assert.notDeepEqual(locks, packages)
      await commit('combined')
      await git('restore', '--source=HEAD~1', '--staged', '--worktree', '--', ...tracked)
      await run(host, 'npm', 'ci', '--include=dev')
      assert.deepEqual(sourceSnapshot(host), original)
      assert.deepEqual(packageSnapshot(host), locks)
      await operate(false)
    } else {
      // Only the test's unmodified, byte-verified installation can be replaced.
      await shadcn(host, 'add', '@weimo/tree', '--diff')
      assert.deepEqual(sourceSnapshot(host), merged)
      assert.deepEqual(packageSnapshot(host), packages)
      await shadcn(host, 'add', '@weimo/tree', '-y', '--overwrite')
      checkInstallation(host, process.cwd(), parts, merged, 'tree')
      assert.notDeepEqual(sourceSnapshot(host), merged)
      await operate(true)
      for (const path of ['button.tsx', '_internal/theme.css']) {
        appendFileSync(join(host, 'src', parts, 'weimo', path), '\n/* local-customization */\n')
      }
      const customized = sourceSnapshot(host)
      const lock = packageSnapshot(host)
      for (const flag of ['--dry-run', '--diff']) {
        const report = await shadcn(host, 'add', '@weimo/button', '@weimo/tree', flag)
        assert.match(report, /button\.tsx/)
        assert.match(report, /theme\.css/)
        if (flag === '--diff') assert.match(report, /local-customization/)
        assert.deepEqual(sourceSnapshot(host), customized)
        assert.deepEqual(packageSnapshot(host), lock)
      }
    }
  }
})
