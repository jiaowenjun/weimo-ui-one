import assert from 'node:assert/strict'
import type { Page } from 'playwright'

export async function checkSidebar(page: Page, touch: boolean) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const panel = page.locator('[data-sidebar-variant]')
  const dialog = page.getByRole('dialog', { name: '目录' })
  const close = button('关闭目录')
  const trigger = button('打开 Open')
  const count = async () => Number(await page.locator('#requests').textContent())
  const waitOpen = async () => {
    await dialog.waitFor()
    await page.waitForFunction(() => document.querySelector('dialog')?.getBoundingClientRect().x === 12)
  }
  const waitClosed = async () => {
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await page.locator('dialog[open]').count(), 0)
  }
  const resize = async (width: number) => {
    await page.setViewportSize({ width, height: 780 })
    await page
      .locator('[data-sidebar-variant=' + (width < 700 ? 'drawer' : 'normal') + ']')
      .waitFor({ state: 'attached' })
  }
  if (touch) {
    await trigger.tap()
    await waitOpen()
    await page.touchscreen.tap(313, 360)
    await waitClosed()
    assert.equal(await count(), 1)
    assert(await trigger.evaluate((el) => el === document.activeElement))
    await trigger.tap()
    await waitOpen()
    if (page.context().browser()?.browserType().name() === 'chromium') {
      const cdp = await page.context().newCDPSession(page)
      const finger = (
        type: 'touchCancel' | 'touchEnd' | 'touchMove' | 'touchStart',
        x: number,
        y: number,
        timestamp?: number,
      ) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          ...(timestamp === undefined ? {} : { timestamp }),
          touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }],
        })
      await finger('touchStart', 240, 360)
      await finger('touchMove', 170, 360)
      await finger('touchMove', 130, 362)
      await page.waitForFunction(() => document.querySelector('dialog')!.getBoundingClientRect().x < 0)
      await finger('touchCancel', 0, 0)
      await waitOpen()
      // A positive scrollTop can be just the first frame of a native fling. Starting
      // the next stroke then can make Chromium consume it to stop the scroll.
      const moves = await panel.evaluateHandle((el) => {
        const prevented: boolean[] = []
        const listeners = new AbortController()
        el.addEventListener('touchmove', (event) => prevented.push(event.defaultPrevented), {
          signal: listeners.signal,
          passive: true,
        })
        el.addEventListener('scrollend', () => el.setAttribute('data-scrolled', ''), {
          once: true,
        })
        return { prevented, listeners }
      })
      // Sample a steady 210px stroke so the browser needn't extrapolate a fling
      // from two uneven CDP dispatch intervals on a busy runner.
      const scrollStart = Date.now() / 1000
      await finger('touchStart', 235, 440, scrollStart)
      for (let i = 1; i <= 6; i++)
        await finger('touchMove', 235 - i, 440 - 35 * i, scrollStart + i * 0.03)
      await finger('touchEnd', 0, 0, scrollStart + 0.19)
      await page.waitForFunction(() => document.querySelector('aside')!.scrollTop > 0)
      await page.locator('aside[data-scrolled]').waitFor()
      const afterScroll = await panel.evaluate((el) => el.scrollTop)
      assert(afterScroll > 0)
      const scroll = await moves.evaluate((log) => log.prevented.splice(0))
      assert(scroll.length && !scroll.some(Boolean), '纵向滚动应交给浏览器')
      assert.equal(await count(), 1)
      await finger('touchStart', 255, 410)
      await finger('touchMove', 200, 410)
      await finger('touchMove', 115, 410)
      await finger('touchMove', 35, 407)
      await finger('touchEnd', 0, 0)
      await waitClosed()
      assert.equal(await count(), 2)
      const swipe = await moves.evaluate((log) => {
        log.listeners.abort()
        return log.prevented
      })
      await moves.dispose()
      assert(swipe[0], '首次横向移动应由抽屉处理，避免惯性手势截获下一次点击')
      await trigger.and(page.locator(':focus')).waitFor()
      const tap = await page.evaluateHandle(() => {
        const events: string[] = []
        const listeners = new AbortController()
        for (const type of ['pointerdown', 'pointercancel', 'pointerup', 'click', 'close']) {
          document.addEventListener(
            type,
            (e) => {
              const el = e.target as Element
              events.push(type + ' ' + (el.id || el.tagName))
            },
            { capture: true, signal: listeners.signal },
          )
        }
        return { events, listeners }
      })
      try {
        await trigger.tap()
        await waitOpen()
      } catch (cause) {
        const events = await tap.evaluate((log) => log.events)
        throw new Error('长滑后单次点按重开失败 ' + JSON.stringify(events), { cause })
      } finally {
        await tap.evaluate((log) => log.listeners.abort())
        await tap.dispose()
      }
      assert.equal(await panel.evaluate((el) => el.scrollTop), afterScroll)
      // A 64px flick in 80ms should dismiss without passing the half-width threshold.
      const now = Date.now() / 1000
      await finger('touchStart', 210, 380, now)
      await finger('touchMove', 178, 380, now + 0.04)
      await finger('touchMove', 146, 380, now + 0.07)
      await finger('touchEnd', 0, 0, now + 0.08)
      await waitClosed()
      assert.equal(await count(), 3)
      await cdp.detach()
    } else {
      await close.tap()
      await waitClosed()
    }
    return
  }
  await resize(701)
  assert.equal(await count(), 0)
  await page.getByRole('complementary', { name: '目录' }).waitFor()
  const input = page.getByRole('textbox', { name: '草稿' })
  await input.fill('Draft 21')
  await button('计数 0').click()
  await resize(700)
  assert.deepEqual(await panel.boundingBox(), { x: 30, y: 16, width: 290, height: 748 })
  await resize(699)
  assert.equal(await panel.isVisible(), false)
  await page.evaluate(() => window.scrollTo(0, 480))
  await trigger.press('Enter')
  await waitOpen()
  assert.deepEqual(await panel.boundingBox(), { x: 12, y: 12, width: 290, height: 756 })
  assert.equal(await input.inputValue(), 'Draft 21')
  assert.equal(await button('计数 1').count(), 1)
  assert(await close.evaluate((el) => el === document.activeElement))
  assert.equal(await panel.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(31, 31, 31)')
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), 'hidden')
  const appearance = await close.evaluate((el) => {
    const style = getComputedStyle(el)
    return [style.width, style.height, style.backdropFilter, style.transitionDuration]
  })
  assert.deepEqual(appearance, ['28px', '28px', 'blur(14px)', '0.15s, 0.18s'])
  const scale = (value: number) =>
    page.waitForFunction((expected) => {
      const el = document.querySelector('dialog button')!
      const transform = new DOMMatrixReadOnly(getComputedStyle(el).transform)
      return Math.abs(transform.a - expected) < 0.0001 && el.getAnimations().length === 0
    }, value)
  await close.hover()
  await scale(0.94)
  assert.equal(await close.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(54, 54, 54)')
  await page.mouse.down()
  await scale(0.97)
  await page.mouse.move(400, 320)
  await page.mouse.up()
  await scale(1)
  const slider = page.getByRole('slider', { name: '亮度' })
  const rect = await slider.boundingBox()
  assert(rect)
  await page.mouse.move(rect.x + rect.width - 5, rect.y + rect.height / 2)
  await page.mouse.down()
  await page.mouse.move(rect.x + 5, rect.y + rect.height / 2, { steps: 5 })
  await page.mouse.up()
  assert(Number(await slider.inputValue()) < 10)
  assert.equal(await count(), 0)
  await panel.evaluate((el) => {
    el.scrollTop = 205
  })
  await page.keyboard.press('Escape')
  await waitClosed()
  assert(await trigger.evaluate((el) => el === document.activeElement))
  assert.equal(await page.evaluate(() => scrollY), 480)
  assert.notEqual(
    await page.evaluate(() => getComputedStyle(document.documentElement).overflow),
    'hidden',
  )
  await trigger.press('Enter')
  await waitOpen()
  // Interrupt the exit before its animation promise can close the reopened drawer.
  await page.evaluate(async () => {
    const dialog = document.querySelector('dialog')!
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
    await Promise.resolve()
    if (!dialog.hasAttribute('data-closing')) throw new Error('未进入退场状态')
    document.querySelector<HTMLButtonElement>('#open')!.click()
  })
  await waitOpen()
  await dialog.evaluate(async (el) => {
    await Promise.allSettled(el.getAnimations().map((a) => a.finished))
  })
  assert(await dialog.isVisible())
  assert.equal(await panel.evaluate((el) => el.scrollTop), 205)
  await resize(700)
  assert.equal(await count(), 3)
  assert.equal(await input.inputValue(), 'Draft 21')
  assert.equal(await panel.evaluate((el) => el.scrollTop), 205)
  await resize(701)
  await panel.evaluate((el) => {
    el.scrollTop = 310
  })
  await page.waitForFunction(() => document.querySelector('aside')?.scrollTop === 310)
  assert.equal(await count(), 3)
  await resize(390)
  await waitClosed()
  await button('拒绝').click()
  await trigger.click()
  await waitOpen()
  assert.equal(await panel.evaluate((el) => el.scrollTop), 310)
  await close.click()
  assert.equal(await count(), 4)
  assert.equal(await dialog.isVisible(), true)
  await page.keyboard.press('Escape')
  assert.equal(await count(), 5)
  assert.equal(await dialog.isVisible(), true)
  await page.locator('#keep').dispatchEvent('click')
  await page.keyboard.press('Escape')
  await waitClosed()
  await button('自定义').click()
  await trigger.press('Enter')
  await waitOpen()
  assert.equal(await close.count(), 0)
  await button('完成').click()
  await waitClosed()
  assert(await button('挂载').evaluate((el) => el === document.activeElement))
}
