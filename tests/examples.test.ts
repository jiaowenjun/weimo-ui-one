import assert from 'node:assert/strict'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { webkit } from 'playwright'
import { readRegistry } from '../scripts/registry.ts'
import { listen, load, origin as candidateOrigin } from './candidate/site.ts'
import { openBrowser, serve } from './browser.ts'
import { put, temporaryDirectory } from './consumer/fixture.ts'
import {
  checkInstallation,
  createHost,
  packageSnapshot,
  run,
  shadcn,
  sourceSnapshot,
} from './consumer/host.ts'
import pkg from '../package.json' with { type: 'json' }

const folder = process.argv.includes('--candidate') ? process.argv.at(-1) : undefined
const candidate = folder ? load(folder, process.cwd()) : null
const prefix = candidate?.prefix ?? '/r/'
if (candidate) {
  const server = await listen(candidate, 'preview')
  after(() => server.close())
}

// Exercise the text the visitor gets, including the selected alias. No rewriting exports
// or imports in the host. Keep the linked tree/breadcrumb demo last so a missing
// dependency cannot be masked by a previous example.
for (const { name } of readRegistry(process.cwd()).items) {
  test('App.tsx · ' + name, async (t) => {
    const origin = candidate ? candidateOrigin : await serve(t, process.cwd())
    const browser = await openBrowser(t)
    const page = await browser.newPage()
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin + '/components/' + name + '/#examples')
    const examples = page.locator('#examples[open]')
    const alias = examples.getByLabel('组件目录')
    await alias.waitFor()
    await page.locator('summary').filter({ hasText: '按需安装' }).click()
    const url = origin + prefix + name + '.json'
    assert.equal(
      await page.locator('.command').innerText(),
      'npx shadcn@' + pkg.devDependencies.shadcn + ' add ' + url,
    )
    const host = temporaryDirectory(t)
    const parts = await createHost(host, 'minimal', origin, prefix)
    const before = sourceSnapshot(host)
    const add = (...flags: string[]) => shadcn(host, 'add', url, '-y', ...flags)
    const initial = packageSnapshot(host)
    await add('--dry-run')
    assert.deepEqual(packageSnapshot(host), initial)
    assert.deepEqual(sourceSnapshot(host), before)
    await add()
    checkInstallation(host, process.cwd(), parts, before, name)
    const installed = packageSnapshot(host)
    await add()
    assert.deepEqual(packageSnapshot(host), installed)
    checkInstallation(host, process.cwd(), parts, before, name)

    const samples = []
    const source = examples.locator('pre code')
    for (const choice of await examples.locator('.choices button').all()) {
      await choice.click()
      await alias.fill('')
      assert((await source.innerText()).includes('@/components/weimo/' + name))
      await alias.fill('@/' + parts + '/')
      const code = await source.innerText()
      assert(code.includes('@/' + parts + '/weimo/' + name))
      assert.doesNotMatch(code, /\.\.\/\.\.\/registry\/|@\/components\//)
      const title = await choice.innerText()
      samples.push({ code, linked: title === '路径联动', title })
    }
    assert(samples.length)
    const second = await webkit.launch()
    t.after(() => second.close())
    const preview = await serve(t, host)
    for (const { code, linked, title } of samples.sort((a, b) => Number(a.linked) - Number(b.linked))) {
      t.diagnostic(name + ' · ' + title)
      if (linked) {
        const other = name === 'tree' ? 'breadcrumb' : 'tree'
        assert(code.includes('@/' + parts + '/weimo/' + other))
        await shadcn(host, 'add', '@weimo/' + other, '-y')
      }
      put(host, 'src/App.tsx', code)
      put(
        host,
        'src/main.tsx',
        [
          'import {createRoot} from "react-dom/client"',
          'import App from "./App"',
          'createRoot(document.getElementById("root")!).render(<App />)',
        ].join('\n'),
      )
      await run(host, join(host, 'node_modules/.bin/tsc'), '--noEmit')
      await run(host, join(host, 'node_modules/.bin/vite'), 'build')
      for (const engine of [browser, second]) {
        const sample = await engine.newPage()
        sample.setDefaultTimeout(7000)
        sample.on('pageerror', (error) => errors.push(error.message))
        await sample.goto(preview)
        await sample.locator('#root').waitFor({ state: 'visible' })
        await sample.close()
      }
    }
    assert.deepEqual(errors, [])
  })
}
