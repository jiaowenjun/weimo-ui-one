import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildRegistry } from '../../scripts/build-registry.ts'
import { openBrowser, serve } from '../browser.ts'
import { makeFixture, temporaryDirectory } from './fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  dependencies,
  shadcn,
  sourceSnapshot,
  type Profile,
} from './host.ts'

const profiles: Profile[] = process.argv.includes('--presets') ? ['base', 'radix'] : ['minimal']

for (const profile of profiles) {
  test('从独立 Registry 安装并操作 · ' + profile, { timeout: 360_000 }, async (t) => {
    const { root, publish, probe, retired } = makeFixture(t)
    const host = temporaryDirectory(t)
    publish(probe, retired)
    await buildRegistry(root)
    const url = await serve(t, root)
    const get = (name: string) => fetch(url + '/r/' + name + '.json')
    assert.equal((await get('retired')).status, 200)
    publish(probe)
    await buildRegistry(root)
    for (const name of ['retired', 'row', 'theme', 'next', 'tag-actions', 'unknown']) {
      assert.equal((await get(name)).status, 404, name)
    }
    const components = await createHost(host, profile, url)
    const browser = await openBrowser(t)
    const app = await serve(t, host)
    async function measure(installed: boolean) {
      const size = await bundle(host, components, installed)
      const page = await browser.newPage()
      page.setDefaultTimeout(5000)
      const requests: string[] = []
      page.on('request', (r) => requests.push(r.url()))
      await page.goto(app)
      await page.locator('#root button').first().waitFor()
      if (installed) {
        const control = page.getByRole('button', { name: '计数 0' })
        await control.focus()
        await page.keyboard.press('Enter')
        const changed = page.getByRole('button', { name: '计数 1' })
        await changed.waitFor()
        assert(
          await changed.evaluate(
            (el) => getComputedStyle(el).getPropertyValue('--wm-action').length > 0,
          ),
        )
        const color = () => changed.evaluate((el) => getComputedStyle(el).backgroundColor)
        const oldColor = await color()
        assert.notEqual(oldColor, 'rgba(0, 0, 0, 0)')
        await page.locator('html').evaluate((el) => (el.dataset.wmMode = 'light'))
        assert.equal(await color(), oldColor)
        await page.locator('body').evaluate((el) => (el.dataset.wmMode = 'dark'))
        const dark = await color()
        assert.notEqual(dark, oldColor)
        await page.locator('body').evaluate((el) => el.removeAttribute('data-wm-mode'))
        assert.equal(await color(), oldColor)
        await page.locator('html').evaluate((el) => (el.dataset.wmBrand = 'blue'))
        assert.notEqual(await color(), oldColor)
      }
      await page.close()
      return {
        ...size,
        requests: requests.length,
        files: sourceSnapshot(host).size,
        dependencies: Object.keys(dependencies(host)).length,
      }
    }

    const baseline = await measure(false)
    const original = sourceSnapshot(host)
    const initial = dependencies(host)
    const add = (...args: string[]) => shadcn(host, 'add', '@weimo/delivery-probe', '-y', ...args)
    await add('--dry-run')
    assert.deepEqual(original, sourceSnapshot(host))
    assert.deepEqual(initial, dependencies(host))
    await add()
    const verify = () => checkInstallation(host, root, components, original)
    verify()
    const after = dependencies(host)
    assert.deepEqual(
      Object.keys(after).filter((k) => !(k in initial)),
      ['clsx'],
    )
    for (const [name, version] of Object.entries(initial)) assert.equal(after[name], version)
    assert(existsSync(join(host, 'node_modules/clsx/package.json')))
    await add()
    verify()
    assert.deepEqual(dependencies(host), after)
    const installed = await measure(true)
    t.diagnostic(JSON.stringify({ profile, baseline, installed }))
    if (profile === 'minimal') {
      // A successful --path install can flatten _internal/ and break relative imports.
      const before = sourceSnapshot(host)
      await add('--path', 'src/wrong')
      assert(existsSync(join(host, 'src/wrong/theme.css')))
      assert.throws(() => checkInstallation(host, root, components, before), /安装位置不符/)
    }
  })
}
