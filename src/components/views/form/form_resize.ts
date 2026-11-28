export const formResizeKey = Symbol('formResize')

export interface FormResize {
  enabled(): boolean
  span(key: number, original: number): number
  saveSpan(key: number, span: number | null): void
  startGlobal(event: PointerEvent): void
  moveGlobal(event: PointerEvent): void
  finishGlobal(event: PointerEvent): void
  cancelGlobal(event: PointerEvent): void
  adjustGlobal(delta: number): void
  resetGlobal(): void
}
