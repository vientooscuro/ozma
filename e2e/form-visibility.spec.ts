import { expect, test, type Page } from '@playwright/test'
import { startHarness } from './harness/server'

const setAddressVisible = (page: Page, visible: boolean) =>
  page.evaluate((value) => (window as any).setAddressVisible(value), visible)

test('responsive grid keeps outline keys, keyboard order and resized widths across row visibility changes', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto(harness.url('form-visibility.html'))
    const address = page.getByRole('textbox', { name: 'address' })
    const notes = page.getByRole('textbox', { name: 'notes' })
    const handle = page.locator('#address [role="separator"]')
    await handle.press('ArrowLeft')
    await expect(handle).toHaveAttribute('aria-valuenow', '3')
    const resized = await page
      .locator('#address')
      .evaluate((el) => el.clientWidth)

    for (const [width, containerWidth, columns] of [
      [575, 575, 1],
      [576, 540, 2],
      [767, 540, 2],
      [768, 720, 3],
    ]) {
      await page.setViewportSize({ width, height: 800 })
      await expect(page.locator('#container')).toHaveCSS(
        'width',
        `${containerWidth}px`,
      )
      const tops = await page
        .locator('#breakpoints > div')
        .evaluateAll((cols) => cols.map((col) => col.getBoundingClientRect().top))
      expect(tops.filter((top) => top === tops[0])).toHaveLength(columns)
      await address.focus()
      await expect(address).toBeFocused()
      await setAddressVisible(page, false)
      await expect(address).toHaveCount(0)
      await expect(page.locator('#address')).toBeHidden()
      await expect(page.locator('#notes')).toHaveAttribute(
        'data-studio-form-section',
        '2',
      )
      await page.getByRole('textbox', { name: 'name' }).press('Tab')
      await expect(notes).toBeFocused()
      await setAddressVisible(page, true)
      await expect(address).toBeVisible()
      await expect(notes).toBeFocused()
    }

    await page.setViewportSize({ width: 1200, height: 800 })
    await expect(handle).toHaveAttribute('aria-valuenow', '3')
    await expect(page.locator('#address')).toHaveJSProperty(
      'clientWidth',
      resized,
    )
  } finally {
    await harness.close()
  }
})
