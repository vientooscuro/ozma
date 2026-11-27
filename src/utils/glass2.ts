import type { IThemeRef } from '@/utils_colors'

export const lightEditorialTheme = 'light-glass-editorial'
export const darkEditorialTheme = 'dark-glass-editorial'

export const isEditorialTheme = (themeRef: IThemeRef | null): boolean => {
  const name = themeRef?.name
  return name === lightEditorialTheme || name === darkEditorialTheme
}

export const isGlass2Theme = (themeRef: IThemeRef | null): boolean => {
  const name = themeRef?.name
  return (
    name === 'dark-glass' ||
    name === 'light-glass-cool' ||
    name === 'light-glass-warm' ||
    isEditorialTheme(themeRef)
  )
}
