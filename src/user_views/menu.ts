import type { IExecutedValue, ValueType } from '@ozma-io/ozmadb-js/client'

import {
  attrToLink,
  linkAttribute,
  type IAttrToLinkOpts,
  type Link,
} from '@/links'
import { rawToUserString, type UserString } from '@/state/translations'
import { valueToPunnedText, type ICombinedValue } from '@/user_views/combined'
import { mapMaybe, tryDicts } from '@/utils'
import type { ColorVariantAttribute } from '@/utils_colors'
import {
  themeVariantAttribute,
  colorVariantFromAttribute,
} from '@/utils_colors'

interface IMenuBase {
  name: UserString
  size?: number
}

interface IMenuBadge {
  value: unknown
  variant: ColorVariantAttribute
}

export interface IMenuLink extends IMenuBase {
  icon?: string
  link: Link
  badge?: IMenuBadge
}

export interface IMenuCategory extends IMenuBase {
  content: MenuValue[]
}

export type MenuValue = IMenuLink | IMenuCategory

export const parseMenuBadge = (badge: unknown): IMenuBadge | undefined => {
  if (typeof badge !== 'object' || badge === null || !('value' in badge)) {
    return undefined
  }

  return {
    value: badge.value,
    variant: colorVariantFromAttribute(
      'variant' in badge ? badge.variant : undefined,
      themeVariantAttribute('danger'),
    ),
  }
}

// New-format menu: a single json column holding menu objects or arrays of them.
export const convertNewMenu = (
  raw: unknown,
  opts: IAttrToLinkOpts,
): MenuValue[] => {
  const entries = Array.isArray(raw) ? raw : [raw]
  return mapMaybe((entry: unknown) => convertNewMenuEntry(entry, opts), entries)
}

const convertNewMenuEntry = (
  raw: unknown,
  opts: IAttrToLinkOpts,
): MenuValue | undefined => {
  if (typeof raw !== 'object' || raw === null) return undefined
  const entry = raw as Record<string, unknown>
  const name = rawToUserString(entry.name)
  if (name === null) return undefined
  const base: IMenuBase = { name }
  if ('size' in entry) {
    const size = Number(entry.size)
    if (!Number.isNaN(size)) base.size = size
  }

  if ('content' in entry) {
    return Array.isArray(entry.content)
      ? { ...base, content: convertNewMenu(entry.content, opts) }
      : undefined
  }
  const link = attrToLink(entry, opts)
  if (link === null) return undefined
  const icon = typeof entry.icon === 'string' ? entry.icon : undefined
  return { ...base, icon, badge: parseMenuBadge(entry.badge), link }
}

type Attributes = Record<string, unknown>

interface IOldMenuRow {
  values: (ICombinedValue | IExecutedValue)[]
  attributes?: Attributes
  deleted?: boolean
}

// Old-format menu: (category, button) columns, grouped by category text.
export const convertOldMenu = (
  rows: readonly IOldMenuRow[],
  view: {
    categoryType: ValueType
    buttonType: ValueType
    attributes: Attributes
    buttonAttributes: Attributes
  },
  opts: IAttrToLinkOpts,
): IMenuCategory[] => {
  const categories = new Map<string, IMenuLink[]>()
  for (const row of rows) {
    if (row.deleted) continue

    const categoryName = valueToPunnedText(view.categoryType, row.values[0])
    let content = categories.get(categoryName)
    if (content === undefined) {
      content = []
      categories.set(categoryName, content)
    }

    const cell = row.values[1]
    const attr = (name: string) =>
      tryDicts<string, unknown>(
        name,
        cell.attributes,
        view.buttonAttributes,
        row.attributes,
        view.attributes,
      )
    const link = attrToLink(linkAttribute(attr), opts)
    if (link === null) continue
    const icon = attr('icon')
    content.push({
      name: valueToPunnedText(view.buttonType, cell),
      link,
      icon: typeof icon === 'string' ? icon : undefined,
    })
  }
  return Array.from(categories, ([name, content]) => ({ name, content }))
}
