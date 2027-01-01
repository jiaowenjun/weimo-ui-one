import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test, type TestContext } from 'node:test'
import { chromium, webkit, type Page } from 'playwright'
import { buildRegistry } from '../../scripts/build-registry.ts'
import { serve } from '../browser.ts'
import { put, temporaryDirectory } from '../consumer/fixture.ts'
import {
  bundle,
  checkInstallation,
  createHost,
  packageSnapshot,
  shadcn,
  sourceSnapshot,
} from '../consumer/host.ts'
import observed from './golden/observed.json' with { type: 'json' }

async function trial(t: TestContext) {
  const root = temporaryDirectory(t)
  const paths = ['slider.tsx', 'slider.module.css', '_internal/theme.css']
  for (const path of paths) {
    const file = path.startsWith('_') ? 'registry/weimo/' + path : 'tests/migration/slider/' + path
    put(
      root,
      'registry/weimo/' + path,
      readFileSync(file, 'utf8').replace('../../../registry/weimo/', './'),
    )
  }
  const files = paths.map((path, i) => ({
    type: i ? 'registry:file' : 'registry:component',
    path: 'registry/weimo/' + path,
    target: '@components/weimo/' + path,
  }))
  put(root, 'registry.json', {
    name: 'weimo-test',
    homepage: 'https://example.invalid',
    items: [{ name: 'slider', type: 'registry:component', files }],
  })
  await buildRegistry(root)
  return { root, url: await serve(t, root) }
}

function example(components: string) {
  return `import {Slider} from "@/${components}/weimo/slider"
 import {useState} from "react"
 const query=new URLSearchParams(location.search)
 const mode=query.get('mode')??'light'
 export function Example(){
  const [value,setValue]=useState(Number(query.get('value')??50))
  const [events,log]=useState<number[]>([])
  return <><div id="mount" data-wm-mode={mode} style={{boxSizing:"border-box",width:200,height:60,padding:"20px 30px",background:mode==="light"?"white":"#1f1f1f"}}>
    <Slider ariaLabel="灰度" min={0} max={100} value={value}
      onValueChange={n=>{log(xs=>[...xs,n]);setValue(n)}}/>
  </div><output>{JSON.stringify(events)}</output></>
 }`
}

async function checkEntry(page: Page) {
  const state = await page.getByRole('slider').evaluate((e) => ({
    scoped: e.parentElement!.hasAttribute('data-wm-ui'),
    diameter: e.parentElement!.lastElementChild!.getBoundingClientRect().width,
  }))
  assert.deepEqual(state, { scoped: true, diameter: 14 }, '实际运行的是旧入口或滑块尺寸发生漂移')
}

for (const profile of ['minimal', 'base', 'radix'] as const) {
  test('滑块试迁 · ' + profile, { timeout: 240000 }, async (t) => {
    const { root, url } = await trial(t)
    const host = temporaryDirectory(t)
    const components = await createHost(host, profile, url)
    const original = sourceSnapshot(host),
      packages = packageSnapshot(host)
    const add = (...args: string[]) => shadcn(host, 'add', '@weimo/slider', '-y', ...args)
    await add('--dry-run')
    assert.deepEqual(sourceSnapshot(host), original)
    for (let i = 0; i < 2; i++) {
      await add()
      checkInstallation(host, root, components, original, 'slider')
      assert.deepEqual(packageSnapshot(host), packages)
    }
    const sample = example(components)
    await bundle(host, components, sample)
    const app = await serve(t, host)
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch()
      try {
        const page = await browser.newPage({
          viewport: { width: 1050, height: 760 },
          deviceScaleFactor: 1,
        })
        page.setDefaultTimeout(5000)
        const name = engine === chromium ? 'chromium' : 'webkit'
        const baseline = observed[name]
        assert.equal(baseline.withoutReset, 18)
        for (const mode of ['light', 'dark'] as const) {
          for (const value of profile === 'minimal' ? [0, 50, 100] : [50]) {
            await page.goto(app + '/?mode=' + mode + '&value=' + value)
            const input = page.getByRole('slider')
            await checkEntry(page)
            if (profile === 'minimal') {
              const file = name + '-' + mode + '-' + value + '.png'
              const actual = await page.locator('#mount').screenshot({ animations: 'disabled' })
              const expected = readFileSync('tests/migration/golden/' + file)
              if (!actual.equals(expected)) {
                // Non-macOS backends use different PNG encoders and edge antialiasing.
                const changed = await page.evaluate(
                  async (pair) => {
                    const ctx = document.createElement('canvas').getContext('2d')!
                    const [a, b] = await Promise.all(
                      pair.map(async (data) => {
                        const img = new Image()
                        img.src = 'data:image/png;base64,' + data
                        await img.decode()
                        ctx.drawImage(img, 0, 0)
                        return ctx.getImageData(0, 0, 200, 60).data
                      }),
                    )
                    let count = 0
                    for (let i = 0; i < a!.length; i += 4)
                      if ([0, 1, 2].some((c) => Math.abs(a![i + c]! - b![i + c]!) > 6)) count++
                    return count
                  },
                  [actual.toString('base64'), expected.toString('base64')],
                )
                assert(changed <= 12, file + ' 差异像素 ' + changed)
                t.diagnostic(file + ' 跨平台像素差异 ' + changed)
              }
            }
            if (value === 50) {
              await input.focus()
              for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End'])
                await page.keyboard.press(key)
              await input.click()
              assert.equal(
                await page.locator('output').textContent(),
                JSON.stringify(baseline.slider[mode].events),
              )
            }
          }
        }
      } finally {
        await browser.close()
      }
    }
    if (profile !== 'minimal') return
    // Recreate the observed partial installation after declining a conflicting overwrite.
    const base = 'src/' + components + '/weimo/'
    put(
      host,
      base + 'slider.tsx',
      `import './slider.css'
   export function Slider(props:{ariaLabel:string,min:number,max:number,value:number,onValueChange:(n:number)=>void}){
     return <div><input type="range" aria-label={props.ariaLabel}/><span className="old"/></div>
   }`,
    )
    put(
      host,
      base + 'slider.css',
      '@import "./tokens.css"; .old{display:block;width:14px;border:2px solid var(--old-card)}',
    )
    put(host, base + 'tokens.css', ':root{--old-card:white}')
    const legacy = sourceSnapshot(host)
    await add('--dry-run')
    assert.deepEqual(legacy, sourceSnapshot(host))
    // Only test the two new files plus the unchanged entry. Ignore pre-existing legacy files.
    const before = new Map(legacy)
    for (const file of ['slider.tsx', 'slider.module.css', '_internal/theme.css'])
      before.delete(base + file)
    assert.throws(() => checkInstallation(host, root, components, before, 'slider'), /安装位置不符/)
    await bundle(host, components, sample)
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      await page.goto(app)
      await assert.rejects(checkEntry(page), /旧入口/)
    } finally {
      await browser.close()
    }
  })
}
