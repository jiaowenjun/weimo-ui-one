// Optional re-capture into a new folder. It never updates the approved fixtures.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, realpathSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { build, preview } from 'vite'
import { noteTags } from '../tests/components/tag-scenarios.ts'

const root = realpathSync(process.argv[2])
const results = join(root, 'observed')
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const versions = read('versions.json')
assert(versions.packages.tagtree)
mkdirSync(results)
const src = join(root, 'cases')
const html =
  '<html><head><meta charset="utf-8"><style>body{margin:0}#mount{width:200px;height:60px;padding:20px 30px;box-sizing:border-box}.dark body{background:#1f1f1f}#media{position:relative;display:grid;place-items:center;background:white;width:150px;height:90px}canvas{position:absolute;inset:0}#media button{position:relative}</style></head><body><div id="app"></div><script type="module" src="./main.tsx"></script></body></html>'
const cases = ['core', 'biji', 'douban', 'tagtree']
const output = {}
const write = (file, data) => writeFileSync(join(src, file), data)
for (const name of ['tagtree', 'core']) mkdirSync(join(src, name), { recursive: true })
for (const name of ['slider', 'frosted-icon-button']) {
  for (const file of read('source/core/registry/' + name + '.json').files)
    write('core/' + basename(file.target), file.content)
}
for (const name of cases) {
  write(name + '/index.html', html)
  const code =
    name === 'core'
      ? `
  import {Slider} from './slider'
  import {FrostedIconButton} from './frosted-icon-button'
  const params=new URLSearchParams(location.search)
  if(params.has('reset'))document.head.insertAdjacentHTML('beforeend','<style>*{box-sizing:border-box}</style>')
  document.documentElement.className=params.get('mode')||''
  function Sample(){
   const [value,set]=React.useState(Number(params.get('value')??50))
   return <><div id="mount"><Slider ariaLabel="灰度" min={0} max={100} value={value}
    onValueChange={n=>{events.push(n);set(n)}}/></div>
    <div id="media"><canvas width="150" height="90" ref={c=>{c?.getContext('2d').fillRect(0,0,150,90)}}/>
    <FrostedIconButton aria-label="菜单">+</FrostedIconButton></div></>
  }
  `
      : `
  import {TagTree} from '${name === 'tagtree' ? '../../source/tagtree/src/components/tag-tree/tag-tree' : 'weimo-ui-tagtree/components/tag-tree'}'
  const input=${JSON.stringify(noteTags)}
  function Sample(){
    const held=location.search.includes('held')
    return <TagTree nodes={input} expandedTags={[]} selectedTag={held?'写作/日记':undefined}
     onExpandedTagsChange={tags=>events.push(['expand',tags])} onSelect={tag=>events.push(['select',tag])}/>
  }
  `
  write(
    name + '/main.tsx',
    `import React from 'react'
  import {createRoot} from 'react-dom/client'
  const events=window.trace=[]
  ${code}
  createRoot(document.getElementById("app")).render(<Sample/>)
  `,
  )
}
const link = join(root, 'node_modules')
symlinkSync(
  resolve(import.meta.dirname, '../../weimo-ui/packages/weimo-ui-core/node_modules'),
  link,
  'dir',
)
try {
  for (const name of cases) {
    const config = {
      root: join(src, name),
      configFile: false,
      publicDir: false,
      cacheDir: join(root, 'cache'),
      logLevel: 'error',
      build: { outDir: join(root, 'pages', 'replay', name) },
      base: './',
    }
    if (name === 'tagtree') {
      const entries = Object.entries(read('source/core/package.json').exports)
      config.resolve = {
        alias: Object.fromEntries(
          entries.map(([key, value]) => [
            'weimo-ui-core/' + key.slice(2),
            join(root, 'source/core/src', (value.import ?? value.default).slice(7).replace(/\.js$/, '')),
          ]),
        ),
      }
    }
    await build(config)
  }
} finally {
  unlinkSync(link)
}

const server = await preview({
  root,
  configFile: false,
  publicDir: false,
  appType: 'mpa',
  build: { outDir: 'pages' },
  preview: { host: '127.0.0.1', port: 0 },
})
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({
        viewport: { width: 1050, height: 760 },
        deviceScaleFactor: 1,
      })
      page.setDefaultTimeout(5000)
      page.on('pageerror', (e) => console.error(e.message))
      const record = (output[engine.name()] = { version: browser.version(), slider: {}, tree: {} })
      const go = (name, query) => page.goto(origin + '/replay/' + name + '/?' + query)
      const bar = page.getByRole('slider')
      const diameter = () => bar.evaluate((e) => e.parentElement.lastElementChild.offsetWidth)
      await go('core', '')
      record.withoutReset = await diameter()
      for (const mode of ['light', 'dark']) {
        for (const value of [0, 50, 100]) {
          await go('core', 'reset&mode=' + mode + '&value=' + value)
          await bar.waitFor()
          const file = engine.name() + '-' + mode + '-' + value + '.png'
          await page.locator('#mount').screenshot({ animations: 'disabled', path: join(results, file) })
          if (value === 50) {
            const button = page.getByRole('button', { name: '菜单' })
            const tone = await button.getAttribute('data-background-tone')
            await bar.focus()
            for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) await page.keyboard.press(key)
            await bar.click()
            record.slider[mode] = {
              diameter: await diameter(),
              tone,
              events: await page.evaluate(() => window.trace),
            }
          }
        }
      }
      for (const name of cases.slice(1)) {
        const branch = (record.tree[name] = {})
        for (const state of ['controlled', 'held']) {
          await go(name, state)
          const toggle = page.getByRole('button', { name: state === 'held' ? '收起 写作' : '展开 写作' })
          await toggle.click()
          // Observe the legacy DOM only after the 200ms removal animation.
          await page.waitForTimeout(370)
          branch[state] = await page.evaluate(() => ({
            events: window.trace,
            expanded: document.querySelector('[role=treeitem]').getAttribute('aria-expanded') === 'true',
          }))
        }
      }
      console.log(engine.name(), JSON.stringify(record))
    } finally {
      await browser.close()
    }
  }
  writeFileSync(join(results, 'observed.json'), JSON.stringify(output, null, 2) + '\n')
} finally {
  await server.close()
}
