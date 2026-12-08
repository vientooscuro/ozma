import { createServer, type ViteDevServer } from 'vite'

// Serves the pages in e2e/harness with the project's own Vite config, so a
// test can mount real components and styles from src in a real browser.
export async function startHarness(): Promise<{
  url: (page: string) => string
  close: () => Promise<void>
}> {
  const server: ViteDevServer = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false },
    // Pre-bundle only what the harness pages import, not the whole app.
    optimizeDeps: { entries: ['e2e/harness/*.html'] },
  })
  await server.listen()
  const base = server.resolvedUrls?.local[0]
  if (!base) throw new Error('The harness server has no local URL')
  return {
    url: (page) => new URL(`e2e/harness/${page}`, base).href,
    close: () => server.close(),
  }
}
