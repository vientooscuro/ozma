import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// Array-reference cells ask for their names one by one.
test('names asked in one tick are fetched with one request', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('entries-batch.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const result = await page.evaluate(async () => {
      const { entries, CurrentEntries } = (window as any).harness
      const state = { current: new CurrentEntries() }
      const requested: number[][] = []
      const context = {
        state,
        commit: (name: string, params: unknown) =>
          entries.mutations[name](state, params),
        dispatch: async (_: string, params: any) =>
          params.func({
            getAnonymousUserView: async (_query: string, args: any) => {
              requested.push(args.ids)
              return {
                info: {
                  columns: [{ name: 'id' }, { name: 'main' }],
                  punType: { type: 'string' },
                  mainEntity: null,
                },
                result: {
                  rows: args.ids.map((id: number) => ({
                    values: [{ value: id }, { value: `name ${id}` }],
                  })),
                },
              }
            },
          }),
      }
      const ref = {
        fetchBy: 'entity',
        entity: { schema: 'public', name: 'items' },
      }
      const names = await Promise.all(
        [
          [1, 2],
          [2, 3],
          [4],
        ].map((ids, cell) =>
          entries.actions.getEntriesByIds(context, {
            reference: cell,
            ref,
            ids,
          }),
        ),
      )
      return { requested, names }
    })
    expect(result.requested).toEqual([[1, 2, 3, 4]])
    expect(result.names[1]).toEqual({ 2: 'name 2', 3: 'name 3' })
  } finally {
    await harness.close()
  }
})
