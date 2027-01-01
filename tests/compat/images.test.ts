import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer, type ServerResponse } from 'node:http'
import { test } from 'node:test'
import { chromium, firefox, webkit } from 'playwright'
import { serve } from '../browser.ts'
import { temporaryDirectory } from '../consumer/fixture.ts'
import { bundle, checkInstallation, createHost, shadcn, sourceSnapshot } from '../consumer/host.ts'
import { launch } from './pages.ts'

test('实装图片组件 · 跨域读取、上传、中止与重试', async (t) => {
  const host = temporaryDirectory(t)
  const root = process.cwd()
  const parts = await createHost(host, 'minimal', await serve(t, root))
  const before = sourceSnapshot(host)
  await shadcn(host, 'add', '@weimo/image-uploader', '@weimo/image-cutout', '-y')
  checkInstallation(host, root, parts, before, 'image-uploader', 'image-cutout')
  const example = readFileSync('tests/compat/images-app.tsx', 'utf8')
  await bundle(host, parts, example.replaceAll('../../registry/weimo/', '@/' + parts + '/weimo/'))
  const origin = await serve(t, host)
  const png = readFileSync('site/assets/image-view.png')

  for (const engine of [chromium, firefox, webkit]) {
    await t.test(engine.name(), { timeout: 60000 }, async (t) => {
      const uploads: Buffer[] = []
      let reads = 0
      let preflight = false
      let received!: (response: ServerResponse) => void
      const pending = new Promise<ServerResponse>((resolve) => {
        received = resolve
      })
      const server = createServer((req, res) => {
        res.setHeader('Cache-Control', 'no-store')
        if (req.headers.origin !== origin) return res.writeHead(403).end()
        if (req.url === '/image' && req.method === 'GET') {
          if (++reads > 1) res.setHeader('Access-Control-Allow-Origin', origin)
          return res.writeHead(200, { 'Content-Type': 'image/png' }).end(png)
        }
        if (req.url !== '/upload') return res.writeHead(404).end()
        res.setHeader('Access-Control-Allow-Origin', origin)
        if (req.method === 'OPTIONS') {
          preflight = req.headers['access-control-request-method'] === 'POST'
          return res
            .writeHead(204, {
              'Access-Control-Allow-Methods': 'POST',
              'Access-Control-Allow-Headers': 'Content-Type',
            })
            .end()
        }
        if (req.method !== 'POST') return res.writeHead(405).end()
        const chunks: Buffer[] = []
        req.on('data', (chunk) => chunks.push(chunk))
        req.on('end', () => {
          uploads.push(Buffer.concat(chunks))
          if (uploads.length === 1) received(res)
          else if (uploads.length === 2) res.writeHead(503).end()
          else res.end('/saved.png')
        })
      })
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
      t.after(() => {
        server.close()
        server.closeAllConnections()
      })
      const address = server.address()
      assert(address && typeof address === 'object')
      const endpoint = 'http://127.0.0.1:' + address.port
      const browser = await launch(t, engine)
      const page = await browser.newPage()
      page.setDefaultTimeout(10000)
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      await page.goto(origin + '/?endpoint=' + encodeURIComponent(endpoint))
      await page
        .getByRole('alert')
        .filter({ hasText: /请检查地址和跨域授权/ })
        .waitFor()
      await button('重试').click()
      await page.getByText('image/png 640 480', { exact: true }).waitFor()
      assert.equal(reads, 2)
      await page
        .locator('input[type=file]')
        .setInputFiles({ name: 'paper.png', mimeType: 'image/png', buffer: png })
      const send = button('确认图片')
      await send.click()
      const first = await pending
      const aborted = page.waitForEvent(
        'requestfailed',
        (r) => r.url() === endpoint + '/upload' && r.method() === 'POST',
      )
      await button('取消上传').click()
      await aborted
      first.end('/discarded.png')
      await send.click()
      await page.getByText('上传失败，请重试').waitFor()
      assert.equal(await page.getByTestId('results').textContent(), '[]')
      await button('重试上传').click()
      await page.getByText('上传成功').waitFor()
      assert.equal(await page.getByTestId('results').textContent(), '["/saved.png"]')
      assert(preflight)
      assert.equal(uploads.length, 3)
      for (const data of uploads) assert(data.equals(png))
      assert.deepEqual(errors, [])
    })
  }
})
