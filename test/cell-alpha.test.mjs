import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  cachedCellAlpha,
  clearCellAlphaCache,
} from '../src/components/views/table/cell_alpha.ts'

globalThis.document = { documentElement: { getAttribute: () => null } }

test('computed styles are read once per kind of cell', () => {
  let reads = 0
  const read = () => ++reads > 0
  const cell = (className) => ({ className, getAttribute: () => null })

  assert.equal(cachedCellAlpha(cell('table-td'), read), true)
  assert.equal(cachedCellAlpha(cell('table-td cell-alpha-blur'), read), true)
  assert.equal(reads, 1)
  cachedCellAlpha(cell('table-td selected'), read)
  assert.equal(reads, 2)
  clearCellAlphaCache()
  cachedCellAlpha(cell('table-td'), read)
  assert.equal(reads, 3)
})
