import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

test('a failing realtime refresh backs off instead of spinning', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('realtime-backoff.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const attempts = await page.evaluate(async () => {
      window.fetch = async () => new Response('{"ticket":"t"}')
      // A server that answers the subscription with a fallback frame.
      class Socket {
        static OPEN = 1
        readyState = 1
        onopen?: () => void
        onmessage?: (event: { data: string }) => void
        private answered = false
        constructor() {
          setTimeout(() => this.onopen?.())
        }
        send(message: string) {
          if (message === 't' || this.answered) return
          this.answered = true
          setTimeout(() => this.onmessage?.({ data: '{"fallback":"cursor"}' }))
        }
      }
      window.WebSocket = Socket as unknown as typeof WebSocket

      let count = 0
      const store = {
        state: { auth: { api: { token: null } } },
        dispatch: async () => ({ ticket: 't' }),
      }
      const data = {
        realtime: { cursor: 'cursor', schema: 1, topics: {} },
        attributes: {},
      }
      ;(window as any).watchView(store, 'view', data, async () => {
        count++
        throw new Error('offline')
      })
      await new Promise((resolve) => setTimeout(resolve, 1200))
      return count
    })
    // The first attempt is immediate, then 500 ms, 1 s, 2 s and so on.
    expect(attempts).toBe(2)
  } finally {
    await harness.close()
  }
})
