import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildRegistry } from '../scripts/build-registry.ts'
import { openBrowser, serve } from './browser.ts'
import { previousSource, put, temporaryDirectory } from './consumer/fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  dependencies,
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
  const previous = previousSource(t)
  await buildRegistry(previous)
  const old = await serve(t, previous)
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
    // Early versions kept the sampler inline in button.tsx.
    const hasSampler = sourceSnapshot(host).has('src/' + parts + '/weimo/_internal/glass.ts')
    assert.equal(sourceSnapshot(host).size - initial.size, hasSampler ? 8 : 7)
    await operate(true)
    const merged = sourceSnapshot(host)
    const packages = packageSnapshot(host)
    await add(second)
    assert.deepEqual(sourceSnapshot(host), merged)
    assert.deepEqual(packageSnapshot(host), packages)

    if (first === 'button') {
      assert.notDeepEqual(locks, packages)
      // The original button and the new controls must share a single theme.
      const controls = ['slider', 'switch', 'toolbar']
      await add(...controls)
      checkInstallation(host, process.cwd(), parts, merged, ...controls)
      assert.equal(sourceSnapshot(host).size - merged.size, 6)
      assert.deepEqual(packageSnapshot(host), packages)
      const prior = sourceSnapshot(host)
      const deps = dependencies(host)
      await add('menu')
      checkInstallation(host, process.cwd(), parts, prior, 'menu')
      const withMenu = sourceSnapshot(host)
      assert.equal(withMenu.size - prior.size, 2)
      assert.deepEqual(dependencies(host), deps)
      await add('dialog')
      checkInstallation(host, process.cwd(), parts, withMenu, 'dialog')
      assert.equal(sourceSnapshot(host).size - withMenu.size, 2)
      const dialog = '@radix-ui/react-dialog'
      assert(dependencies(host)[dialog])
      assert.deepEqual(dependencies(host), { ...deps, [dialog]: dependencies(host)[dialog] })
      const installed = packageSnapshot(host)
      const standalone = ['card', 'glass-label', 'animated-number', 'notice', 'sidebar']
      for (const name of standalone) {
        const previous = sourceSnapshot(host)
        await add(name)
        checkInstallation(host, process.cwd(), parts, previous, name)
        const added = name === 'glass-label' ? (hasSampler ? 3 : 4) : 2
        assert.equal(sourceSnapshot(host).size - previous.size, added)
        assert.deepEqual(packageSnapshot(host), installed)
      }
      const entries = [...standalone, ...controls, 'menu', 'dialog']
      for (const name of entries) {
        appendFileSync(join(host, 'src', parts, 'weimo', name + '.tsx'), '\n// custom-' + name + '\n')
      }
      const customized = sourceSnapshot(host)
      const preview = (...options: string[]) =>
        shadcn(host, 'add', ...entries.map((name) => '@weimo/' + name), ...options)
      const plan = await preview('--dry-run')
      for (const name of entries) assert(plan.includes(name + '.tsx'), plan)
      assert.deepEqual(sourceSnapshot(host), customized)
      assert.deepEqual(packageSnapshot(host), installed)
      // The CLI only prints the first five files of a combined diff. Check all
      // customized entries, including files beyond that preview.
      const summary = await preview('--diff')
      assert.deepEqual(sourceSnapshot(host), customized)
      assert.deepEqual(packageSnapshot(host), installed)
      for (const name of entries) {
        const file = 'src/' + parts + '/weimo/' + name + '.tsx'
        const report = summary.includes(file) ? summary : await preview('--diff', file)
        assert(report.includes(file), report)
        assert(report.includes('custom-' + name), report)
        assert.deepEqual(sourceSnapshot(host), customized)
        assert.deepEqual(packageSnapshot(host), installed)
      }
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
      const business = [
        'site-shell',
        'document-view',
        'document-card',
        'composer',
        'image-cutout',
        'image-uploader',
        'image-viewer',
        'stats',
        'heatmap',
        'mini-site',
      ]
      const prior = sourceSnapshot(host)
      await add(...business)
      checkInstallation(host, process.cwd(), parts, prior, ...business)
      await operate(true)
      for (const path of [
        'button.tsx',
        '_internal/theme.css',
        ...business.map((name) => name + '.tsx'),
      ]) {
        appendFileSync(join(host, 'src', parts, 'weimo', path), '\n/* local-customization */\n')
      }
      const customized = sourceSnapshot(host)
      const lock = packageSnapshot(host)
      for (const name of business) {
        const file = 'src/' + parts + '/weimo/' + name + '.tsx'
        const plan = await shadcn(host, 'add', '@weimo/' + name, '--dry-run')
        assert(plan.includes(file), plan)
        const report = await shadcn(host, 'add', '@weimo/' + name, '--diff', file)
        assert.match(report, /local-customization/)
        assert.deepEqual(sourceSnapshot(host), customized)
        assert.deepEqual(packageSnapshot(host), lock)
      }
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
