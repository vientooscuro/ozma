import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

test('both menu formats convert to the same tree', async ({ page }) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('menu.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const trees = await page.evaluate(() => {
      const { convertNewMenu, convertOldMenu } = (window as any).menu
      const opts = { homeSchema: 'user', defaultTarget: 'root' }
      const link = { ref: { schema: 'crm', name: 'deals' } }
      const names = (entries: any[]): unknown[] =>
        entries.map((entry) =>
          entry.content
            ? [entry.name, names(entry.content)]
            : [entry.name, entry.icon ?? null],
        )
      const string = { type: 'string' }
      const row = (category: string, button: string, deleted = false) => ({
        deleted,
        values: [
          { value: category },
          { value: button, attributes: { link, icon: 'home' } },
        ],
      })
      return [
        names(
          convertNewMenu(
            [
              { name: 'Sales', content: [{ name: 'Deals', ...link }] },
              { name: 'Broken', content: 1 },
              { content: [] },
            ],
            opts,
          ),
        ),
        names(
          convertOldMenu(
            [row('Sales', 'Deals'), row('Sales', 'Gone', true)],
            {
              categoryType: string,
              buttonType: string,
              attributes: {},
              buttonAttributes: {},
            },
            opts,
          ),
        ),
      ]
    })
    expect(trees).toEqual([
      [['Sales', [['Deals', null]]]],
      [['Sales', [['Deals', 'home']]]],
    ])
  } finally {
    await harness.close()
  }
})
