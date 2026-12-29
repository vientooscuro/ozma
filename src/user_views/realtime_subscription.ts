// HTTP/Realtime.fs accepts a single replacement subscription per socket.
const maxTopics = 1800
const maxCursors = 256
const maxBytes = 72 * 1024
const encoder = new TextEncoder()

interface Snapshot {
  topics: Record<string, number>
  cursor?: string | null
}

export function subscriptionMessage<T extends { snapshot: Snapshot }>(
  views: Iterable<T>,
): { message: string; overflow: Set<T> } {
  const topics = new Set<string>()
  const cursors = new Set<string>()
  const overflow = new Set<T>()
  // Charge the envelope even for a topics-only array. Each id includes a
  // separator; this upper bound avoids serializing the whole set per view.
  let bytes = '{"topics":[],"cursors":[]}'.length
  const charge = (id: string) => encoder.encode(JSON.stringify(id)).length + 1
  for (const view of views) {
    const { snapshot } = view
    const cursor = snapshot.cursor
    const newCursor = cursor && !cursors.has(cursor)
    const keys = Object.keys(snapshot.topics).filter((key) => !topics.has(key))
    if (
      topics.size + keys.length > maxTopics ||
      (newCursor && cursors.size >= maxCursors)
    ) {
      overflow.add(view)
      continue
    }
    const nextBytes = keys.reduce(
      (sum, key) => sum + charge(key),
      newCursor ? bytes + charge(cursor) : bytes,
    )
    if (nextBytes > maxBytes) {
      overflow.add(view)
      continue
    }
    bytes = nextBytes
    for (const key of keys) topics.add(key)
    if (cursor) cursors.add(cursor)
  }
  return {
    message: JSON.stringify(
      cursors.size
        ? { topics: [...topics], cursors: [...cursors] }
        : [...topics],
    ),
    overflow,
  }
}

export function batchSync(send: () => void) {
  let queued = false
  return () => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      send()
    })
  }
}
