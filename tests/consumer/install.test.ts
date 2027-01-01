import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { buildRegistry } from '../../scripts/build-registry.ts'
import { openBrowser, serve } from '../browser.ts'
import { checkActions, checkColors } from '../components/button.checks.ts'
import { makeFixture, temporaryDirectory } from './fixture.ts'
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

// Keep the synthetic dependency and bad-path checks isolated from the real catalog.
async function probeRegistry(t: TestContext) {
  const { root, publish, probe, retired } = makeFixture(t)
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
  return { root, url }
}

for (const profile of profiles) {
  for (const name of ['button', 'delivery-probe']) {
    test('独立安装并操作 · ' + name + ' · ' + profile, { timeout: 360_000 }, async (t) => {
      const isButton = name === 'button'
      const { root, url } = isButton
        ? { root: process.cwd(), url: await serve(t, process.cwd()) }
        : await probeRegistry(t)
      const host = temporaryDirectory(t)
      const components = await createHost(host, profile, url)
      const browser = await openBrowser(t)
      const app = await serve(t, host)
      const example = isButton
        ? readFileSync('site/examples/save.tsx', 'utf8')
            .replace('../../registry/weimo/', '@/' + components + '/weimo/')
            .replace('function SaveButton', 'function Example')
        : 'import { DeliveryProbe as Example } from "@/' + components + '/weimo/delivery-probe"'

      async function measure(installed: boolean) {
        const size = await bundle(host, components, installed ? example : '')
        const page = await browser.newPage({ reducedMotion: 'reduce' })
        page.setDefaultTimeout(5000)
        const requests: string[] = []
        page.on('request', (r) => requests.push(r.url()))
        await page.goto(app)
        const original = page.locator('#root button').first()
        await original.waitFor()
        const hostStyle = await original.evaluate((el) => {
          const style = getComputedStyle(el)
          return [style.color, style.backgroundColor, style.padding, style.font, style.borderRadius]
        })
        if (installed) {
          const control = page.getByRole('button', { name: isButton ? '保存笔记' : '计数 0' })
          const color = () => control.evaluate((el) => getComputedStyle(el).backgroundColor)
          const oldColor = await color()
          assert.notEqual(oldColor, 'rgba(0, 0, 0, 0)')
          await page.locator('html').evaluate((el) => (el.dataset.wmMode = 'light'))
          assert.equal(await color(), oldColor)
          await page.locator('body').evaluate((el) => (el.dataset.wmMode = 'dark'))
          assert.notEqual(await color(), oldColor)
          await page.locator('body').evaluate((el) => el.removeAttribute('data-wm-mode'))
          assert.equal(await color(), oldColor)
          await page.locator('html').evaluate((el) => (el.dataset.wmBrand = 'blue'))
          assert.notEqual(await color(), oldColor)
          await control.focus()
          await page.keyboard.press('Enter')
          const changed = page.getByRole('button', { name: isButton ? '已保存' : '计数 1' })
          await changed.waitFor()
          if (isButton) assert(await changed.isDisabled())
        }
        await page.close()
        return {
          hostStyle,
          metrics: {
            ...size,
            requests: requests.length,
            files: sourceSnapshot(host).size,
            dependencies: Object.keys(dependencies(host)).length,
          },
        }
      }

      const baseline = await measure(false)
      const original = sourceSnapshot(host)
      const initial = dependencies(host)
      const packages = packageSnapshot(host)
      // Exercise both the one-line URL in the guide and an existing @weimo namespace.
      const item = isButton && profile !== 'base' ? url + '/r/button.json' : '@weimo/' + name
      const add = (...args: string[]) => shadcn(host, 'add', item, '-y', ...args)
      await add('--dry-run')
      assert.deepEqual(original, sourceSnapshot(host))
      assert.deepEqual(packages, packageSnapshot(host))
      await add()
      const verify = () => checkInstallation(host, root, components, original, name)
      verify()
      const after = dependencies(host)
      if (isButton) {
        assert.deepEqual(packageSnapshot(host), packages)
        assert.equal(sourceSnapshot(host).size - original.size, 3)
      } else {
        assert.deepEqual(
          Object.keys(after).filter((k) => !(k in initial)),
          ['clsx'],
        )
        for (const [key, version] of Object.entries(initial)) assert.equal(after[key], version)
        assert(existsSync(join(host, 'node_modules/clsx/package.json')))
      }
      await add()
      verify()
      assert.deepEqual(dependencies(host), after)
      if (isButton) assert.deepEqual(packageSnapshot(host), packages)
      const installed = await measure(true)
      assert.deepEqual(installed.hostStyle, baseline.hostStyle, '宿主已有按钮的样式被修改')
      t.diagnostic(
        JSON.stringify({ profile, name, baseline: baseline.metrics, installed: installed.metrics }),
      )
      if (isButton && profile === 'minimal') {
        const form = readFileSync('tests/components/button-app.tsx', 'utf8').replace(
          '../../registry/weimo/',
          '@/' + components + '/weimo/',
        )
        await bundle(host, components, form)
        for (const [description, check] of [
          ['表单、键盘、图标名称与独立移除', checkActions],
          ['品牌明暗组合、局部主题、减少动态、强制颜色与磨砂降级', checkColors],
        ] as const) {
          await t.test(description, async () => {
            const page = await browser.newPage({ reducedMotion: 'reduce' })
            page.setDefaultTimeout(4000)
            await page.goto(app)
            await check(page)
            await page.close()
          })
        }
      }
      if (!isButton && profile === 'minimal') {
        // A successful --path install can flatten _internal/ and break relative imports.
        const before = sourceSnapshot(host)
        await add('--path', 'src/wrong')
        assert(existsSync(join(host, 'src/wrong/theme.css')))
        assert.throws(() => checkInstallation(host, root, components, before, name), /安装位置不符/)
      }
    })
  }
}
