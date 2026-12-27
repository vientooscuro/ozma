import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  declareThemeStyles,
  isEditorialTheme,
  isGlass2Theme,
  themeStyleFromData,
  resolveThemeStyle,
} from '../src/utils/glass2.ts'

const ref = (name) => ({ schema: 'user', name })

test('built-in themes keep their layout by name', () => {
  assert.equal(resolveThemeStyle(ref('dark-glass')), 'dark-glass')
  assert.equal(isGlass2Theme(ref('light-glass-warm')), true)
  assert.equal(isEditorialTheme(ref('dark-glass-editorial')), true)
  assert.equal(isGlass2Theme(ref('brand')), false)
  assert.equal(resolveThemeStyle(null), 'default')
})

test('a renamed theme keeps its layout through family and dark', () => {
  assert.equal(themeStyleFromData(null, null), undefined)
  assert.equal(themeStyleFromData('glass', false), 'light-glass')
  declareThemeStyles({
    user: { brand: { style: themeStyleFromData('editorial', true) } },
  })
  assert.equal(resolveThemeStyle(ref('brand')), 'dark-glass-editorial')
  assert.equal(isEditorialTheme(ref('brand')), true)
})
