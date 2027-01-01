import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestContext } from 'node:test'
import type { Browser, BrowserType, Page } from 'playwright'

export async function launch(t: TestContext, engine: BrowserType) {
  // macOS Firefox resolves its profile folder before using Playwright's
  // temporary profile. Keep that lookup out of the user's Library as well.
  const home =
    process.platform === 'darwin' && engine.name() === 'firefox'
      ? await mkdtemp(join(tmpdir(), 'weimo-firefox-'))
      : undefined
  let browser: Browser | undefined
  t.after(async () => {
    try {
      await browser?.close()
    } finally {
      if (home) await rm(home, { recursive: true, force: true, maxRetries: 4 })
    }
  })
  // Pre-create these paths so macOS won't add delete protection to them.
  if (home) {
    for (const dir of ['Documents', 'Downloads', 'Library/Application Support/Firefox/Profiles'])
      await mkdir(join(home, dir), { recursive: true })
  }
  browser = await engine.launch(home ? { env: { ...process.env, CFFIXED_USER_HOME: home } } : {})
  return browser
}

export async function visit(page: Page, origin: string, name: string) {
  await page.goto(origin + '/components/' + name + '/')
  await page.locator('#api').waitFor()
}

export async function expand(page: Page) {
  for (const section of ['#examples', '#api', '.install:has(.command)'])
    await page.locator(section + ' summary').click()
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
  })
}
