import type { AttributesMap } from '@ozma-io/ozmadb-js/client'
import { shallowReactive } from 'vue'
import type { IThemeRef } from '@/utils_colors'

export const lightEditorialTheme = 'light-glass-editorial'
export const darkEditorialTheme = 'dark-glass-editorial'

// Layouts and stylesheets are keyed by the names of the built-in themes. A theme
// row says which one it uses with `family` and `dark`, so copies and renames keep
// it. Rows without them are matched by their own name.
const familyStyles: Partial<Record<string, [light: string, dark?: string]>> = {
  glass: ['light-glass', 'dark-glass'],
  'glass-cool': ['light-glass-cool'],
  'glass-warm': ['light-glass-warm'],
  editorial: [lightEditorialTheme, darkEditorialTheme],
}

export const themeStyleFromData = (
  family: unknown,
  dark: unknown,
): string | undefined =>
  typeof family === 'string'
    ? familyStyles[family]?.[dark === true ? 1 : 0]
    : undefined

const declaredStyles = shallowReactive(new Map<string, string>())

export const declareThemeStyles = (
  themes: Record<string, Record<string, { style?: string }>>,
): void => {
  declaredStyles.clear()
  for (const [schema, schemaThemes] of Object.entries(themes)) {
    for (const [name, { style }] of Object.entries(schemaThemes)) {
      if (style !== undefined) declaredStyles.set(`${schema}.${name}`, style)
    }
  }
}

export const resolveThemeStyle = (themeRef: IThemeRef | null): string => {
  if (themeRef === null) return 'default'
  const key = `${themeRef.schema}.${themeRef.name}`
  return declaredStyles.get(key) ?? themeRef.name
}

export const isEditorialTheme = (themeRef: IThemeRef | null): boolean => {
  const name = resolveThemeStyle(themeRef)
  return name === lightEditorialTheme || name === darkEditorialTheme
}

export const isEditorialStudio = (themeRef: IThemeRef | null): boolean =>
  isEditorialTheme(themeRef) && themeRef?.appearance === 'studio'

export const isEditorialFeaturedList = (
  themeRef: IThemeRef | null,
  attributes: AttributesMap | undefined,
): boolean =>
  isEditorialTheme(themeRef) && attributes?.['editorial_featured_list'] === true

export const editorialTableColumnsTarget = (scope: string): string =>
  `editorial-table-columns-${scope}`

export const parseTableTitle = (value: string) => {
  const suffix = /\s*\(([0-9\s]*)\)\s*$/u.exec(value)
  const digits = suffix?.[1].replace(/\s/gu, '')
  return {
    title: suffix ? value.slice(0, suffix.index) : value,
    count: digits ? Number(digits) : null,
  }
}

export const isGlass2Theme = (themeRef: IThemeRef | null): boolean => {
  const name = resolveThemeStyle(themeRef)
  return (
    name === 'dark-glass' ||
    name === 'light-glass-cool' ||
    name === 'light-glass-warm' ||
    isEditorialTheme(themeRef)
  )
}
