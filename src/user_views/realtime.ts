import type FunDBAPI from '@ozma-io/ozmadb-js/client'
import type { IRealtimeSnapshot } from '@ozma-io/ozmadb-js/types'
import type { Store } from 'vuex'
import type { ICombinedUserViewDataParams } from './combined'
import { applyRowUpdate, type RowUpdate } from './realtime_rows'
import { batchSync, subscriptionMessage } from './realtime_subscription'
import { deepEquals } from '@/utils'
import { apiUrl } from '@/api'
import { clearFieldAttributesCache } from '@/field_attributes'
import { clearSessionCache } from '@/session_cache'

export type RealtimeSnapshot = IRealtimeSnapshot

interface Subscription {
  snapshot: RealtimeSnapshot
  base?: ICombinedUserViewDataParams
  pending?: ICombinedUserViewDataParams
  refresh: (
    schemaChanged: boolean,
    data?: ICombinedUserViewDataParams,
  ) => Promise<void>
  onOverflow?: () => void
  poll?: number
  timer?: number
  schemaChanged?: boolean
}

const views = new Map<string, Subscription>()
let socket: WebSocket | undefined
let connecting = false
let retry: number | undefined
let delay = 1000
let clearedVersion: number | undefined

function schedule(id: string, view: Subscription, wait = 250) {
  if (view.timer !== undefined) return
  const run = async () => {
    if (views.get(id) !== view) return
    try {
      if (!document.hidden)
        await view.refresh(
          !!view.schemaChanged,
          view.schemaChanged ? undefined : view.pending,
        )
      wait = 500
    } catch (error) {
      console.warn('Realtime refresh failed', error)
    } finally {
      view.timer = undefined
      // A successful fetch installs a new snapshot. Keep pending changes while editing.
      if (views.get(id) === view)
        schedule(id, view, Math.min(15000, Math.max(500, wait * 2)))
    }
  }
  view.timer = window.setTimeout(() => void run(), wait)
}

function update(
  store: Store<any>,
  current: RealtimeSnapshot | RowUpdate | { fallback: string },
) {
  if ('patch' in current || 'fallback' in current) {
    const cursor = 'patch' in current ? current.cursor : current.fallback
    for (const [id, view] of views) {
      if (!view.base || view.snapshot.cursor !== cursor || view.schemaChanged)
        continue
      view.pending =
        'patch' in current ? applyRowUpdate(view.base, current) : undefined
      const next = view.pending
      if (
        next &&
        'patch' in current &&
        !view.base.deferredRequestLinesNumber &&
        !current.patch.rows.length &&
        !current.patch.moves.length &&
        next.rows?.length === view.base.rows?.length &&
        deepEquals(next.attributes, view.base.attributes) &&
        deepEquals(next.columnAttributes, view.base.columnAttributes) &&
        deepEquals(next.argumentAttributes, view.base.argumentAttributes)
      ) {
        view.snapshot = current.realtime
        view.base = next
        view.pending = undefined
        sync()
      } else {
        schedule(id, view, 0)
      }
    }
    return
  }
  for (const [id, view] of views) {
    const { schema, topics } = view.snapshot
    if (schema !== current.schema) {
      if (clearedVersion !== current.schema) {
        clearedVersion = current.schema
        store.commit('entities/clear')
        store.commit('entries/clear')
        clearFieldAttributesCache()
        clearSessionCache()
      }
      view.schemaChanged = true
      schedule(id, view)
    } else if (
      !view.snapshot.cursor &&
      Object.entries(topics).some(([key, rev]) => {
        const latest = current.topics[key]
        return latest === -1 || latest > rev
      })
    ) {
      schedule(id, view)
    }
  }
}

let overflowing = false

function stopPolling(view: Subscription) {
  window.clearTimeout(view.poll)
  view.poll = undefined
}

function poll(id: string, view: Subscription) {
  if (view.poll !== undefined) return
  // Stagger HTTP refreshes and avoid competing with schema invalidations.
  const run = async () => {
    if (views.get(id) !== view || view.poll === undefined) return
    try {
      if (!document.hidden && view.timer === undefined)
        await view.refresh(false)
    } catch (error) {
      console.warn('Periodic view refresh failed', error)
    } finally {
      // A refresh replaces the subscription unless editing or offline.
      if (views.get(id) === view && view.poll !== undefined) {
        view.poll = undefined
        poll(id, view)
      }
    }
  }
  view.poll = window.setTimeout(
    () => void run(),
    15000 + Math.floor(Math.random() * 5000),
  )
}

const sync = batchSync(() => {
  if (!views.size) return
  const { message, overflow } = subscriptionMessage(views.values())
  for (const [id, view] of views) {
    if (overflow.has(view)) poll(id, view)
    else stopPolling(view)
  }
  if (socket?.readyState === WebSocket.OPEN) socket.send(message)
  const notify = !overflowing && overflow.size > 0
  overflowing = overflow.size > 0
  if (notify) overflow.values().next().value?.onOverflow?.()
})

function reconnect(store: Store<any>) {
  if (!views.size || retry !== undefined) return
  retry = window.setTimeout(() => {
    retry = undefined
    void connect(store)
  }, delay)
  delay = Math.min(30000, delay * 2)
}

async function connect(store: Store<any>) {
  if (socket || connecting || retry !== undefined || !views.size) return
  connecting = true
  try {
    const { ticket } = await store.dispatch(
      'callApi',
      {
        func: (api: FunDBAPI) =>
          api.getRealtimeTicket({ signal: AbortSignal.timeout(15000) }),
      },
      { root: true },
    )
    if (!views.size) return
    const url = new URL(`${apiUrl}/views/realtime`, location.href)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(url)
    socket = ws
    ws.onopen = () => {
      if (socket !== ws) return
      ws.send(ticket)
      sync()
    }
    ws.onmessage = ({ data }) => {
      if (socket !== ws) return
      delay = 1000
      update(store, JSON.parse(data))
    }
    ws.onclose = () => {
      if (socket !== ws) return
      socket = undefined
      reconnect(store)
    }
  } catch {
    reconnect(store)
  } finally {
    connecting = false
  }
}

export function watchView(
  store: Store<any>,
  id: string,
  data: ICombinedUserViewDataParams,
  refresh: Subscription['refresh'],
  onOverflow?: () => void,
) {
  const snapshot = data.realtime
  if (!snapshot) {
    unwatchView(id)
    return
  }
  const previous = views.get(id)
  if (previous) stopPolling(previous)
  window.clearTimeout(previous?.timer)
  if (data.attributes.realtime === false) {
    views.set(id, {
      snapshot: { schema: snapshot.schema, topics: {} },
      refresh,
    })
  } else {
    views.set(id, {
      snapshot,
      refresh,
      onOverflow,
      base: snapshot.cursor ? data : undefined,
    })
  }
  sync()
  if (!socket) void connect(store)
}

export function unwatchView(id: string) {
  const previous = views.get(id)
  if (previous) stopPolling(previous)
  window.clearTimeout(previous?.timer)
  if (!views.delete(id)) return
  if (views.size) sync()
  else {
    overflowing = false
    window.clearTimeout(retry)
    retry = undefined
    socket?.close()
    socket = undefined
  }
}
