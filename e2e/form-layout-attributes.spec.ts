import { test, expect } from '@playwright/test'
import { editorialFormLayout, pairedSubBlocks } from '../src/components/views/form/editorial_form_layout'
import { isEditorialFeaturedList } from '../src/utils/glass2'
import { editorialRecordLayout } from '../src/components/views/form/inline_form'
import { editorialSignedAmount } from '../src/components/views/table/editorial_cell_options'

test('pairs only configured adjacent visible sections', () => {
  expect(pairedSubBlocks([0, 1, 2, 3], [1, 2])).toEqual([1, 2])
  expect(pairedSubBlocks([0, 1, 3], [1, 2])).toEqual([])
  expect(pairedSubBlocks([0, 1, 2, 3], [1, 3])).toEqual([])
  expect(pairedSubBlocks([0, 1, 2], [1, 1])).toEqual([])
})

test('uses configured form and column overrides only for the editorial presentation', () => {
  const attributes = {
    block_sizes: [4, 8],
    editorial_form_layout: {
      block_sizes: [6, 6],
      columns: { example: { form_block: 1, form_order: 3 } },
      block_order: [1, 0],
    },
  }
  const ordinary = editorialFormLayout(attributes, false)
  expect(ordinary.attributes.block_sizes).toEqual([4, 8])
  expect(ordinary.column('example', { form_block: 0 })).toEqual({ form_block: 0 })

  const editorial = editorialFormLayout(attributes, true)
  expect(editorial.attributes.block_sizes).toEqual([6, 6])
  expect(editorial.column('example', { form_block: 0 })).toEqual({
    form_block: 1,
    form_order: 3,
  })
  expect(editorial.blockOrder(2)).toEqual([1, 0])
})

test('ignores malformed overrides and appends unspecified blocks once', () => {
  const layout = editorialFormLayout({
    editorial_form_layout: {
      block_order: [2, 2, -1, 8, '0'],
      columns: { example: null },
    },
  }, true)
  expect(layout.blockOrder(4)).toEqual([2, 0, 1, 3])
  expect(layout.column('example', { caption: 'Example' })).toEqual({ caption: 'Example' })
})

test('featured table styling depends on metadata and the selected theme', () => {
  const editorial = { schema: 'admin', name: 'light-glass-editorial' }
  expect(isEditorialFeaturedList(editorial, { editorial_featured_list: true })).toBe(true)
  expect(isEditorialFeaturedList(editorial, {})).toBe(false)
  expect(isEditorialFeaturedList({ schema: 'admin', name: 'light' }, { editorial_featured_list: true })).toBe(false)
})

test('record layout is selected by attributes, independent of a view name', () => {
  expect(editorialRecordLayout({ editorial_record_layout: 'wide' })).toBe('wide')
  expect(editorialRecordLayout({ editorial_record_layout: 'compact' })).toBe('compact')
  expect(editorialRecordLayout({ editorial_record_layout: 'other' })).toBeNull()
  expect(editorialRecordLayout(undefined)).toBeNull()
})

test('an explicit sign attribute controls display without changing the underlying amount', () => {
  expect(editorialSignedAmount(1250, 'negative', false)).toBe(-1250)
  expect(editorialSignedAmount(1250, 'positive', false)).toBe(1250)
  expect(editorialSignedAmount(-1250, 'positive', false)).toBe(-1250)
  expect(editorialSignedAmount(0, 'negative', false)).toBe(0)
  expect(editorialSignedAmount(1250, undefined, false)).toBeNull()
  expect(editorialSignedAmount(1250, 'negative', true)).toBeNull()
  expect(editorialSignedAmount(Number.NaN, 'negative', false)).toBeNull()
})
