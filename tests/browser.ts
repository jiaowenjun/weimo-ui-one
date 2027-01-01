import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import { chromium } from 'playwright'
import { preview } from 'vite'

// Serve only an already built dist directory, without a dev server or SPA fallback.
export async function serve(t: TestContext, root: string) {
  const server = await preview({
    root,
    configFile: false,
    appType: 'mpa',
    publicDir: false,
    logLevel: 'error',
    preview: { host: '127.0.0.1', port: 0 },
  })
  t.after(() => server.close())
  const address = server.httpServer.address()
  assert(address && typeof address === 'object')
  return 'http://127.0.0.1:' + address.port
}

export async function openBrowser(t: TestContext) {
  const channel = process.env.CHROME_CHANNEL
  const browser = await chromium.launch(channel ? { channel } : {})
  t.after(() => browser.close())
  return browser
}
