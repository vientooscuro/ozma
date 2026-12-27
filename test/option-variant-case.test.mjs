import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { parseOptionVariantRules } from '../src/option_variant_case.ts'

test('parses ids, strings, lists, patterns and defaults', () => {
  const rules = parseOptionVariantRules(`
    option_variant = CASE
      WHEN value IN (1, 2) THEN 'success'
      WHEN value = 3 THEN 'danger'
      WHEN value = 'New' THEN 'info'
      WHEN value IN ('a', 'b') THEN 'warning'
      WHEN lower(name) LIKE '%trial%' THEN 'secondary'
      ELSE 'light'
    END`)
  assert.deepEqual(rules.byId, { 1: 'success', 2: 'success', 3: 'danger' })
  assert.equal(rules.equals.New, 'info')
  assert.deepEqual(rules.listed, { a: 'warning', b: 'warning' })
  assert.deepEqual(rules.contains, [
    { variant: 'secondary', needles: ['trial'] },
  ])
  assert.equal(rules.elseVariant, 'light')
})

test('reads a constant variant and a NOT NULL branch', () => {
  assert.equal(
    parseOptionVariantRules("option_variant = 'primary'").constant,
    'primary',
  )
  assert.equal(
    parseOptionVariantRules(
      "option_variant = CASE WHEN value IS NOT NULL THEN 'info' END",
    ).notNullVariant,
    'info',
  )
})
