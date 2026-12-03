import type { Slot } from 'vue'

export interface IModalTab {
  key: string
  order: number
  autofocus: boolean
  overlayBlurEnabled: boolean
  header: Slot
  content: Slot
  close(): void
  goBack(): void
}
