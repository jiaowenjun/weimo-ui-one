import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'
import { checkNavigation, checkMenu, checkDownload } from '../components/tree.checks.ts'
import { put, temporaryDirectory } from './fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  dependencies,
  packageSnapshot,
  shadcn,
  sourceSnapshot,
  type Profile,
} from './host.ts'

const profiles: Profile[] = process.argv.includes('--presets') ? ['base', 'radix'] : ['minimal']
const dropdown = '@radix-ui/react-dropdown-menu'

for (const profile of profiles) {
  for (const name of ['tree', 'breadcrumb'] as const) {
    test('标签单装与交互 · ' + name + ' · ' + profile, { timeout: 360_000 }, async (t) => {
      const url = await serve(t, process.cwd())
      const host = temporaryDirectory(t)
      const parts = await createHost(host, profile, url)
      const catalog = sourceSnapshot(host)
      const original = dependencies(host)
      const locks = packageSnapshot(host)
      const add = (...options: string[]) => shadcn(host, 'add', '@weimo/' + name, '-y', ...options)
      await add('--dry-run')
      assert.deepEqual(sourceSnapshot(host), catalog)
      assert.deepEqual(packageSnapshot(host), locks)
      await add()
      const after = packageSnapshot(host)
      await add()
      assert.deepEqual(packageSnapshot(host), after)
      checkInstallation(host, process.cwd(), parts, catalog, name)
      assert.equal(sourceSnapshot(host).size - catalog.size, name === 'tree' ? 5 : 3)
      assert.deepEqual(dependencies(host), { ...original, [dropdown]: dependencies(host)[dropdown] })
      assert.equal(
        JSON.parse(readFileSync(join(host, 'node_modules', dropdown, 'package.json'), 'utf8')).version,
        '2.3.3',
      )
      const from = (file: string) =>
        readFileSync(file, 'utf8').replaceAll('../../registry/weimo/', '@/' + parts + '/weimo/')
      if (name === 'tree')
        put(host, 'src/tag-scenarios.ts', readFileSync('tests/components/tag-scenarios.ts', 'utf8'))
      const sample =
        name === 'tree' ? from('tests/components/tree-app.tsx') : from('site/examples/path.tsx')
      const size = await bundle(host, parts, sample)
      t.diagnostic(JSON.stringify({ profile, name, ...size }))
      const app = await serve(t, host)
      for (const engine of profile === 'minimal' ? [chromium, webkit] : [chromium]) {
        const browser = await engine.launch()
        try {
          const page = await browser.newPage({ reducedMotion: 'reduce' })
          page.setDefaultTimeout(4500)
          const errors: string[] = []
          page.on('pageerror', (e) => errors.push(e.message))
          if (name === 'tree') {
            await checkNavigation(page, app)
            await checkMenu(page, app)
            await checkDownload(page, app)
          } else {
            await page.goto(app)
            await page.getByRole('button', { name: '展开省略的面包屑层级' }).click()
            await page.getByRole('menuitem', { name: '散文' }).click()
            assert.equal(await page.locator('output').innerText(), '写作/散文')
            await page.getByRole('button', { name: '写作', exact: true }).click()
            assert.equal(await page.locator('output').innerText(), '写作')
            assert.equal(await page.locator('nav').evaluate((el) => el.getAnimations().length), 0)
          }
          assert.deepEqual(errors, [])
        } finally {
          await browser.close()
        }
      }
      if (name === 'tree') {
        const before = sourceSnapshot(host)
        await shadcn(host, 'add', '@weimo/button', '-y')
        checkInstallation(host, process.cwd(), parts, before, 'button')
        assert.equal(sourceSnapshot(host).size - before.size, 3)
        put(host, 'src/save.tsx', from('site/examples/save.tsx'))
        await bundle(
          host,
          parts,
          'import {SaveButton} from "./save"\n' +
            sample.replace('function Example()', 'function TreeDemo()') +
            '\nfunction Example(){return <><SaveButton/><TreeDemo/></>}',
        )
        const assets = join(host, 'dist/assets')
        const css = readdirSync(assets)
          .filter((f) => f.endsWith('.css'))
          .map((f) => readFileSync(join(assets, f), 'utf8'))
          .join('')
        assert.equal(css.split('--wm-action:').length - 1, 1)
        const browser = await chromium.launch()
        try {
          const page = await browser.newPage()
          page.setDefaultTimeout(4000)
          await page.goto(app + '/?menu')
          await page.getByRole('button', { name: '保存笔记' }).click()
          await page.getByRole('button', { name: '已保存' }).waitFor()
          await page.getByRole('button', { name: '写作 更多操作' }).click()
          await page.getByRole('menu').waitFor()
        } finally {
          await browser.close()
        }
      }
    })
  }
}

if (profiles.includes('minimal'))
  test('按钮和标签树一次安装或先按钮后树均只写入八个文件', async (t) => {
    const url = await serve(t, process.cwd())
    const host = temporaryDirectory(t)
    const parts = await createHost(host, 'minimal', url)
    const before = sourceSnapshot(host)
    const add = (...names: string[]) => shadcn(host, 'add', ...names.map((n) => '@weimo/' + n), '-y')
    await add('button', 'tree')
    checkInstallation(host, process.cwd(), parts, before, 'tree', 'button')
    assert.equal(sourceSnapshot(host).size - before.size, 8)
    const both = sourceSnapshot(host)
    const second = temporaryDirectory(t)
    await createHost(second, 'minimal', url)
    await addTo(second, 'button')
    await addTo(second, 'tree')
    async function addTo(root: string, name: string) {
      await shadcn(root, 'add', '@weimo/' + name, '-y')
    }
    assert.deepEqual(sourceSnapshot(second), both)
    assert.deepEqual(dependencies(second), dependencies(host))
  })
