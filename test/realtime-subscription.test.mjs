import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  batchSync,
  subscriptionMessage,
} from '../src/user_views/realtime_subscription.ts'

const key = (n) => n.toString(16).padStart(32, '0')
const makeView = (cursor, topics = {}) => ({ snapshot: { cursor, topics } })

test('coalesces a burst and permits another sync on the next turn', async () => {
  let sends = 0
  const sync = batchSync(() => sends++)
  for (let i = 0; i < 100; i++) sync()
  await Promise.resolve()
  assert.equal(sends, 1)
  sync()
  await Promise.resolve()
  assert.equal(sends, 2)
})

test('admits 256 unique cursors, skips the entire overflow view and recovers', () => {
  const views = Array.from({ length: 256 }, (_, i) => makeView(key(i)))
  const extra = makeView(key(256), { [key(999)]: 0 })
  const duplicate = makeView(key(0), { [key(0)]: 1 })
  const { message, overflow } = subscriptionMessage([
    ...views,
    extra,
    duplicate,
  ])
  assert.deepEqual([...overflow], [extra])
  assert.equal(JSON.parse(message).cursors.length, 256)
  assert.deepEqual(JSON.parse(message).topics, [key(0)])
  const next = subscriptionMessage([...views.slice(1), extra])
  assert.equal(next.overflow.size, 0)
  assert.ok(JSON.parse(next.message).cursors.includes(key(256)))
})

test('admits 1800 topics, rejects 1801 and keeps the legacy array format', () => {
  const keys = Array.from({ length: 1800 }, (_, i) => key(i))
  const all = makeView(null, Object.fromEntries(keys.map((id) => [id, 1])))
  const extra = makeView(key(1), { [key(1800)]: 0 })
  const shared = makeView(null, { [key(1)]: 0 })
  const { message, overflow } = subscriptionMessage([all, extra, shared])
  assert.deepEqual(JSON.parse(message), keys)
  assert.deepEqual([...overflow], [extra])
  assert.equal(subscriptionMessage([extra, shared]).overflow.size, 0)
})

test('bounds encoded UTF-8 bytes even for multibyte ids', () => {
  const ids = Array.from({ length: 1000 }, (_, i) => [
    i.toString().padStart(32, '界'),
    0,
  ])
  const large = makeView(null, Object.fromEntries(ids))
  const { message, overflow } = subscriptionMessage([large, makeView(key(1))])
  assert.deepEqual([...overflow], [large])
  assert.ok(Buffer.byteLength(message) <= 72 * 1024)
  assert.deepEqual(JSON.parse(message).cursors, [key(1)])
})
