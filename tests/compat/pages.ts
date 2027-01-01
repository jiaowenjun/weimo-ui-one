import type { Page } from 'playwright'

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
