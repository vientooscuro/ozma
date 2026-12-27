import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

test('numbers follow number_format, then the UI language', async ({ page }) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('number-format.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const formatted = await page.evaluate(() => {
      const format = (window as any).formatLocaleNumber
      const two = { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      return [
        format(1234.5, undefined, 'en', two),
        format(1234.5, undefined, 'ru', two),
        format(1234.5, 'RU', 'en', two),
      ]
    })
    expect(formatted).toEqual(['1,234.50', '1\u00a0234,50', '1\u00a0234,50'])
  } finally {
    await harness.close()
  }
})
