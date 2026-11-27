import type { IUserViewArguments } from '@/user_views/combined'

export const inlineFormKey = Symbol('inlineForm')

export const inlineFormHeaderTarget = (scope: string): string =>
  `inline-form-header-${scope}`

export const studentCardKind = ({
  source,
  args,
}: IUserViewArguments): 'admin' | 'marketing' | null => {
  if (source.type !== 'named' || source.ref.schema !== 'crm') return null
  if (source.ref.name === 'student_form') {
    return args?.['presentation'] === 'marketing' ? 'marketing' : 'admin'
  }
  if (source.ref.name === 'student_form_marketing') return 'marketing'
  return null
}

export interface IInlineForm {
  enabled(): boolean
  editing(): boolean
  doubleTap(): boolean
  isActive(field: string): boolean
  open(field: string, finalize: () => boolean): void
  close(field: string): void
}
