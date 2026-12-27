// Reads `option_variant` colours out of an attributes text stored in
// `public.fields_attributes`. Only a fallback: bound mappings sent by the server
// are preferred wherever a view declares one.

export interface IOptionVariantRules {
  // `WHEN ... = 1` and `WHEN ... IN (1, 2)`
  byId: Record<number, string>
  // `WHEN ... = 'value'`
  equals: Record<string, string>
  // `WHEN ... IN ('a', 'b')`
  listed: Record<string, string>
  // `WHEN ... LIKE '%needle%'`
  contains: { variant: string; needles: string[] }[]
  elseVariant?: string
  notNullVariant?: string
  // `option_variant = 'value'` without any CASE
  constant?: string
}

// `option_variant` attributes often nest one CASE inside another (a theme check
// wrapping the value check), so the first END does not close the outer CASE.
// Walk case/end tokens by depth and return the whole balanced expression.
export const extractOptionVariantCase = (
  attributesText: string,
): string | null => {
  const start = attributesText.match(/option_variant\s*=\s*(?=case\b)/i)
  if (start?.index === undefined) {
    return null
  }

  const exprStart = start.index + start[0].length
  const tokens = /\b(case|end)\b/gi
  tokens.lastIndex = exprStart
  let depth = 0
  let token = tokens.exec(attributesText)
  while (token !== null) {
    if (token[1].toLowerCase() === 'case') {
      depth += 1
    } else {
      depth -= 1
      if (depth === 0) {
        return attributesText
          .slice(exprStart, token.index + token[0].length)
          .trim()
      }
    }
    token = tokens.exec(attributesText)
  }

  return null
}

export const parseOptionVariantRules = (
  attributes: string,
): IOptionVariantRules => {
  const rules: IOptionVariantRules = {
    byId: {},
    equals: {},
    listed: {},
    contains: [],
  }

  const caseBody = extractOptionVariantCase(attributes)
  if (caseBody === null) {
    rules.constant = attributes.match(/option_variant\s*=\s*'([^']+)'/im)?.[1]
    return rules
  }

  for (const [, list, variant] of caseBody.matchAll(
    /WHEN[\s\S]*?\bIN\s*\(([^)]*)\)\s*THEN\s*'([^']+)'/gim,
  )) {
    for (const part of list.split(',')) {
      const id = Number.parseInt(part.trim(), 10)
      if (Number.isFinite(id)) rules.byId[id] = variant
    }
    for (const [, value] of list.matchAll(/'([^']+)'/g)) {
      rules.listed[value] = variant
    }
  }

  for (const [, id, variant] of caseBody.matchAll(
    /WHEN[\s\S]*?=\s*(-?\d+)\s*THEN\s*'([^']+)'/gim,
  )) {
    rules.byId[Number.parseInt(id, 10)] = variant
  }

  for (const [, value, variant] of caseBody.matchAll(
    /WHEN[\s\S]*?=\s*'([^']+)'\s*THEN\s*'([^']+)'/gim,
  )) {
    rules.equals[value] = variant
  }

  for (const [, condition, variant] of caseBody.matchAll(
    /WHEN\s*([\s\S]*?)\s*THEN\s*'([^']+)'/gim,
  )) {
    const needles = Array.from(
      condition.matchAll(/like\s*'%([^%']+)%'/gim),
      (match) => match[1].toLowerCase(),
    )
    if (needles.length > 0) rules.contains.push({ variant, needles })
  }

  rules.elseVariant = caseBody.match(/ELSE\s*'([^']+)'/im)?.[1]
  rules.notNullVariant = caseBody.match(
    /WHEN[\s\S]*?\bIS\s+NOT\s+NULL\s*THEN\s*'([^']+)'/im,
  )?.[1]

  return rules
}
