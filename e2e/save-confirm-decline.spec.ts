import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

// A declined save must not look like a successful save with nothing to send.
test('declining a save confirmation stops the action and the navigation', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('save-confirm-decline.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const result = await page.evaluate(async () => {
      const {
        staging,
        query,
        saveAndRunAction,
        messageBoxes,
        finishMessageBox,
      } = (window as any).harness
      const state = staging.state
      state.current.changes = {
        public: { items: { updated: {}, added: {}, deleted: { 1: true } } },
      }
      state.saveConfirms = { a: { message: 'Send the receipt?' } }
      const context = {
        state,
        rootState: {
          translations: { current: { language: 'en', translations: {} } },
        },
        commit: () => {},
        dispatch: async () => ({}),
      }

      const messages: string[] = []
      const decline = async () => {
        while (messageBoxes.length === 0) {
          await new Promise((resolve) => setTimeout(resolve, 10))
        }
        messages.push(messageBoxes[0].message)
        finishMessageBox(messageBoxes[0], false)
      }

      const dispatched: string[] = []
      const submit = (params: unknown) => {
        const saved = staging.actions.submit(context, params)
        void decline()
        return saved
      }
      const store = {
        state: { settings: { current: {} }, auth: { current: null } },
        dispatch: (name: string, params: unknown) => {
          dispatched.push(name)
          return name === 'staging/submit' ? submit(params) : Promise.resolve()
        },
      }
      const action = await saveAndRunAction(
        store,
        { schema: 'public', name: 'print' },
        {},
      )

      const committed: string[] = []
      await query.actions.push(
        {
          state: {},
          commit: (name: string) => committed.push(name),
          dispatch: (_: string, params: unknown) => submit(params),
        },
        { query: {} },
      )

      return { action: action ?? null, dispatched, committed, messages }
    })
    expect(result).toEqual({
      action: null,
      dispatched: ['staging/submit'],
      committed: [],
      messages: ['Send the receipt?', 'Send the receipt?'],
    })
  } finally {
    await harness.close()
  }
})
