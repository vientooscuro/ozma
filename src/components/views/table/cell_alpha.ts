// Computed styles force a recalculation, and most cells of a table look alike,
// so whether a background is translucent is read once per kind of cell.
const cache = new Map<string, boolean>()
const maxEntries = 500

// Call when theme or custom styles change.
export const clearCellAlphaCache = (): void => {
  cache.clear()
}

export const cachedCellAlpha = (
  cell: HTMLElement,
  read: () => boolean,
): boolean => {
  const root = document.documentElement
  const key = [
    root.getAttribute('data-theme-style'),
    root.getAttribute('data-theme'),
    // The class this result toggles must not change the key.
    cell.className.replace(' cell-alpha-blur', ''),
    cell.parentElement?.className,
    cell.getAttribute('style'),
  ].join('|')
  let result = cache.get(key)
  if (result === undefined) {
    if (cache.size >= maxEntries) cache.clear()
    result = read()
    cache.set(key, result)
  }
  return result
}
