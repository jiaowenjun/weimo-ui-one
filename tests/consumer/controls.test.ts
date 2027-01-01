import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'
import { checkToolbar } from '../components/toolbar.checks.ts'
import { checkSwitch } from '../components/switch.checks.ts'
import { checkSlider } from '../components/slider.checks.ts'
import { temporaryDirectory } from './fixture.ts'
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
const checks = { slider: checkSlider, switch: checkSwitch, toolbar: checkToolbar }
for (const profile of profiles) {
  for (const [name, check] of Object.entries(checks)) {
    // The three slider installations with golden screenshots run separately on macOS.
    if (name === 'slider' && profile !== 'minimal') continue
    test('控件实装 · ' + name + ' · ' + profile, { timeout: 300000 }, async (t) => {
      const host = temporaryDirectory(t)
      const source = process.cwd()
      const parts = await createHost(host, profile, await serve(t, source))
      const baseline = await bundle(host, parts)
      const snapshot = sourceSnapshot(host)
      const locks = packageSnapshot(host)
      const original = dependencies(host)
      const add = (...args: string[]) => shadcn(host, 'add', '@weimo/' + name, '-y', ...args)
      await add('--dry-run')
      assert.deepEqual(sourceSnapshot(host), snapshot)
      assert.deepEqual(packageSnapshot(host), locks)
      await add()
      const installed = packageSnapshot(host)
      await add()
      checkInstallation(host, source, parts, snapshot, name)
      assert.equal(sourceSnapshot(host).size - snapshot.size, 3)
      assert.deepEqual(packageSnapshot(host), installed)
      assert.deepEqual(dependencies(host), original)
      assert.deepEqual(installed, locks)
      const sample = (path: string) =>
        readFileSync(path, 'utf8').replaceAll('../../registry/weimo/', '@/' + parts + '/weimo/')
      const size = await bundle(host, parts, sample('site/examples/' + name + '.tsx'))
      t.diagnostic(JSON.stringify({ profile, name, baseline, size }))
      await bundle(host, parts, sample('tests/components/' + name + '-app.tsx'))
      const origin = await serve(t, host)
      for (const engine of [chromium, webkit]) {
        const browser = await engine.launch()
        try {
          for (const touch of [false, true]) {
            const page = await browser.newPage({
              hasTouch: touch,
              viewport: { width: touch ? 320 : 1024, height: 780 },
              colorScheme: touch ? 'dark' : 'light',
            })
            page.setDefaultTimeout(6500)
            const errors: string[] = []
            page.on('pageerror', (e) => errors.push(e.message))
            await page.goto(origin)
            await check(page, touch)
            assert.deepEqual(errors, [])
            await page.close()
          }
        } finally {
          await browser.close()
        }
      }
    })
  }
}
