import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { warmupStatusTone } from '../src/components/form/warmup_status.ts'

test('colors warmup statuses only in warmup fields', () => {
  assert.equal(warmupStatusTone('Статус прогрева', 'Холодный'), 'neutral')
  assert.equal(warmupStatusTone('Статус прогрева (софты)', 'Горячий'), 'clay')
  assert.equal(warmupStatusTone('Статус прогрева', 'Прохладный'), 'info')
  assert.equal(warmupStatusTone('Статус прогрева', 'Тёплый'), 'warning')
  assert.equal(warmupStatusTone('Статус', 'Горячий'), null)
  assert.equal(warmupStatusTone('Статус прогрева', 'Другой'), null)
})
