import { expect, test } from '@playwright/test'
import { startHarness } from './harness/server'

test('the patched client adds its extra headers and asks for tickets', async ({
  page,
}) => {
  const harness = await startHarness()
  try {
    await page.goto(harness.url('ozmadb-client.html'))
    await page.waitForFunction(() => 'harnessReady' in window)
    const result = await page.evaluate(async () => {
      const requests: unknown[] = []
      window.fetch = async (url, init) => {
        const headers = init!.headers as Record<string, string>
        requests.push([url, headers.Authorization, headers['X-OzmaDB-Theme']])
        return new Response('{"ticket":"t"}')
      }
      const api = new (window as any).OzmaDBClient({
        apiUrl: 'http://db/api',
        token: 'secret',
      })
      let theme = 'light'
      api.extraHeaders = () => ({ 'X-OzmaDB-Theme': theme })

      const ticket = await api.getRealtimeTicket()
      theme = 'dark'
      await api.getPermissions()
      return { ticket, requests }
    })
    expect(result).toEqual({
      ticket: { ticket: 't' },
      requests: [
        ['http://db/api/views/realtime-ticket', 'Bearer secret', 'light'],
        ['http://db/api/permissions', 'Bearer secret', 'dark'],
      ],
    })
  } finally {
    await harness.close()
  }
})
