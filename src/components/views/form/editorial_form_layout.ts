type Attributes = Record<string, unknown>

const asObject = (value: unknown): Attributes =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Attributes)
    : {}

export const pairedSubBlocks = (
  sections: number[],
  configured: unknown,
): number[] => {
  if (!Array.isArray(configured) || configured.length !== 2) return []
  const [first, second] = configured
  if (!Number.isInteger(first) || !Number.isInteger(second) || first === second)
    return []
  const index = sections.indexOf(first)
  return index >= 0 && sections[index + 1] === second ? [first, second] : []
}

export const editorialFormLayout = (
  attributes: Attributes,
  enabled: boolean,
) => {
  const layout = enabled ? asObject(attributes['editorial_form_layout']) : {}
  const columns = asObject(layout['columns'])
  return {
    attributes: { ...attributes, ...layout },
    column: (name: string, columnAttributes: Attributes = {}): Attributes => ({
      ...columnAttributes,
      ...asObject(columns[name]),
    }),
    blockOrder: (count: number): number[] => {
      const order = Array.isArray(layout['block_order'])
        ? layout['block_order']
        : []
      const valid = order.filter(
        (index): index is number =>
          Number.isInteger(index) && index >= 0 && index < count,
      )
      return [
        ...new Set([...valid, ...Array.from({ length: count }, (_, i) => i)]),
      ]
    },
  }
}
