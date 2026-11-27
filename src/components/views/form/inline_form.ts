export const inlineFormKey = Symbol('inlineForm')

export const inlineFormHeaderTarget = (scope: string): string =>
  `inline-form-header-${scope}`

export interface IInlineForm {
  enabled(): boolean
  editing(): boolean
  isActive(field: string): boolean
  open(field: string, finalize: () => boolean): void
  close(field: string): void
}
