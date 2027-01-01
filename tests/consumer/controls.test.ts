import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { serve } from '../browser.ts'
import { checkMiniSite } from '../components/mini-site.checks.ts'
import { checkHeatmap } from '../components/heatmap.checks.ts'
import { checkStats } from '../components/stats.checks.ts'
import { checkImageViewer } from '../components/image-viewer.checks.ts'
import { checkImageUploader } from '../components/image-uploader.checks.ts'
import { checkImageCutout } from '../components/image-cutout.checks.ts'
import { checkDocumentView } from '../components/document-view.checks.ts'
import { checkDocumentCard } from '../components/document-card.checks.ts'
import { checkComposer } from '../components/composer.checks.ts'
import { checkSiteShell } from '../components/site-shell.checks.ts'
import { checkCard } from '../components/card.checks.ts'
import { checkGlassLabel } from '../components/glass-label.checks.ts'
import { checkAnimatedNumber } from '../components/animated-number.checks.ts'
import { checkNotice } from '../components/notice.checks.ts'
import { checkSidebar } from '../components/sidebar.checks.ts'
import { checkDialog } from '../components/dialog.checks.ts'
import { checkMenu } from '../components/menu.checks.ts'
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
const checks = {
  slider: checkSlider,
  switch: checkSwitch,
  toolbar: checkToolbar,
  menu: checkMenu,
  dialog: checkDialog,
  sidebar: checkSidebar,
  notice: checkNotice,
  'animated-number': checkAnimatedNumber,
  'glass-label': checkGlassLabel,
  card: checkCard,
}
const business = {
  'document-view': checkDocumentView,
  'document-card': checkDocumentCard,
  composer: checkComposer,
  'image-cutout': checkImageCutout,
  'image-uploader': checkImageUploader,
  'image-viewer': checkImageViewer,
  stats: checkStats,
  heatmap: checkHeatmap,
  'mini-site': checkMiniSite,
  'site-shell': checkSiteShell,
}
const fileCounts: Record<string, number> = {
  'document-view': 3,
  'document-card': 15,
  composer: 17,
  'image-cutout': 5,
  'image-uploader': 13,
  'image-viewer': 10,
  stats: 5,
  heatmap: 4,
  'mini-site': 8,
  'glass-label': 5,
  notice: 5,
  'site-shell': 13,
}
const icons = { 'lucide-react': '1.97.0' }
const menu = { '@radix-ui/react-dropdown-menu': '2.3.3' }
const dialog = { '@radix-ui/react-dialog': '1.3.8' }
const viewerPackages = { ...icons, ...menu, ...dialog }
const editorPackages = {
  '@tiptap/core': '3.32.2',
  '@tiptap/extension-blockquote': '3.32.2',
  '@tiptap/extension-list': '3.32.2',
  '@tiptap/extension-placeholder': '3.32.2',
  '@tiptap/pm': '3.32.2',
  '@tiptap/react': '3.32.2',
  '@tiptap/starter-kit': '3.32.2',
  'lucide-react': '1.97.0',
  'weimo-wdf': '0.1.0',
}
const packages: Record<string, Record<string, string>> = {
  'mini-site': icons,
  'site-shell': icons,
  menu,
  dialog,
  'document-view': { 'weimo-wdf': '0.1.0' },
  'document-card': editorPackages,
  composer: editorPackages,
  'image-viewer': viewerPackages,
  'image-uploader': viewerPackages,
}
for (const profile of profiles) {
  const selected =
    profile === 'minimal'
      ? { ...checks, ...business }
      : process.argv.includes('--business')
        ? business
        : checks
  for (const [name, check] of Object.entries(selected)) {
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
      if (name === 'document-view') {
        assert.equal(existsSync(join(host, 'node_modules', '@tiptap')), false)
        assert.equal(existsSync(join(host, 'node_modules', 'prosemirror-view')), false)
      }
      const installed = packageSnapshot(host)
      await add()
      checkInstallation(host, source, parts, snapshot, name)
      assert.equal(sourceSnapshot(host).size - snapshot.size, fileCounts[name] ?? 3)
      assert.deepEqual(packageSnapshot(host), installed)
      const dependencySpec = packages[name]
      if (dependencySpec) {
        const current = dependencies(host)
        const expected = { ...original }
        for (const [dependency, version] of Object.entries(dependencySpec)) {
          const pinned = current[dependency]
          assert(pinned)
          expected[dependency] = pinned
          assert.equal(
            JSON.parse(readFileSync(join(host, 'node_modules', dependency, 'package.json'), 'utf8'))
              .version,
            version,
          )
        }
        assert.deepEqual(current, expected)
      } else {
        assert.deepEqual(dependencies(host), original)
        assert.deepEqual(installed, locks)
      }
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
            await page.evaluate(async () => {
              await document.fonts.ready
            })
            const requests: string[] = []
            page.on('request', (request) => requests.push(request.url()))
            const expectedRequests = await check(page, touch)
            if (name === 'image-uploader' || name === 'image-cutout') {
              // Only local object URLs and the explicit CORS retry fixture may be read.
              const network = requests.filter((url) => !url.startsWith('blob:' + origin + '/'))
              assert.deepEqual(network, expectedRequests ?? [])
            } else if (dependencySpec || !['slider', 'switch', 'toolbar'].includes(name))
              assert.deepEqual(requests, [])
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

if (profiles.includes('minimal')) {
  for (const { names, count, shared } of [
    {
      names: ['document-view', 'document-card', 'composer'],
      count: 17,
      shared: ['button', 'document-view', 'document-card'],
    },
    {
      names: ['site-shell', 'mini-site', 'heatmap', 'stats'],
      count: 22,
      shared: ['animated-number', 'button', 'glass-label', 'sidebar'],
    },
    {
      names: ['image-viewer', 'image-uploader', 'image-cutout'],
      count: 17,
      shared: ['button', 'menu', 'dialog', 'image-viewer'],
    },
  ]) {
    test(names.join('、') + ' · 合装与倒序逐项添加均写入 ' + count + ' 份文件', async (t) => {
      const url = await serve(t, process.cwd())
      const combined = temporaryDirectory(t)
      const parts = await createHost(combined, 'minimal', url)
      const before = sourceSnapshot(combined)
      const add = (host: string, items: string[]) =>
        shadcn(host, 'add', ...items.map((name) => '@weimo/' + name), '-y')
      await add(combined, names)
      checkInstallation(combined, process.cwd(), parts, before, ...names)
      const installed = sourceSnapshot(combined)
      assert.equal(installed.size - before.size, count)
      const reverse = temporaryDirectory(t)
      await createHost(reverse, 'minimal', url)
      for (const name of names.toReversed()) await add(reverse, [name])
      assert.deepEqual(sourceSnapshot(reverse), installed)
      assert.deepEqual(dependencies(reverse), dependencies(combined))
      const locks = packageSnapshot(reverse)
      await add(reverse, shared)
      assert.deepEqual(sourceSnapshot(reverse), installed)
      assert.deepEqual(packageSnapshot(reverse), locks)
    })
  }
}
