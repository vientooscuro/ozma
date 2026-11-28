<template>
  <b-container fluid class="form_container">
    <b-row class="sm-gutters form-grid-layout">
      <FormGridBlock
        v-for="(block, blockI) in gridContent"
        :key="blockI"
        v-slot="slotProps"
        :block-content="block"
        :first-level="true"
        :has-no-content="block.hasNoContent || false"
        :single-user-view-section="block.singleUserViewSection || false"
        :resize-enabled="canResize(block)"
        :resize-span="resizeSpan(block)"
        :resize-global="block.resizeGlobal || false"
        :stack-basis="stackBasis(block)"
        @resize-start="startResize($event, block)"
        @resize-move="moveResize($event, block)"
        @resize-end="endResize($event, block)"
        @resize-cancel="cancelResize($event, block)"
        @resize-key="resizeKey($event, block)"
        @resize-reset="resetResize(block)"
      >
        <slot :element="slotProps.element" />
      </FormGridBlock>
    </b-row>
  </b-container>
</template>

<script lang="ts">
import { Vue, Component, Prop, Inject } from 'vue-property-decorator'

import FormGridBlock from '@/components/form/FormGridBlock.vue'
import { formResizeKey } from '@/components/views/form/form_resize'
import type { FormResize } from '@/components/views/form/form_resize'

export interface IGridBase {
  size: number
  resizeKey?: number
  resizeGlobal?: boolean
}

export interface IGridInput<T> extends IGridBase {
  type: 'element'
  element: T
  isUserView?: boolean
}

export interface IGridSection<T> extends IGridBase {
  type: 'section'
  anchor?: string
  content: GridElement<T>[]
  singleUserViewSection?: boolean
  hasNoContent?: boolean
  inset?: boolean
}

export interface IGridSubBlock<T> {
  resizeKey?: string
  title?: string
  shared?: boolean
  collapsible?: boolean
  hasCard: boolean
  splitColumns?: boolean
  shortcuts?: { title: string; target: string }[]
  color?: string
  content: GridElement<T>[]
}

export interface IGridSectionWithSubBlocks<T> extends IGridBase {
  type: 'section_with_sub_blocks'
  title?: string
  subBlocks: IGridSubBlock<T>[]
  hasNoContent?: boolean
  stack?: boolean
  anchor?: string
}

export type GridElement<T> = IGridInput<T> | IGridSection<T> | IGridSectionWithSubBlocks<T>

@Component({ components: { FormGridBlock } })
export default class FormGrid extends Vue {
  @Prop({ type: Array }) gridContent!: GridElement<any>[]
  @Inject({ from: formResizeKey, default: null }) resize!: FormResize | null
  private drag: { pointer: number; x: number; span: number; unit: number; key: number } | null = null
  private draftSpan: number | null = null

  stackBasis(block: GridElement<any>): number {
    if (block.type !== 'section_with_sub_blocks') return 0
    if (!block.stack) return block.size / 12
    const stacks = this.gridContent.filter((item) => item.type === 'section_with_sub_blocks' && item.stack)
    return stacks.indexOf(block) % 2 === 0 ? 1 / 3 : 2 / 3
  }

  canResize(block: GridElement<any>): boolean {
    const stacked = this.gridContent.some((item) => item.type === 'section_with_sub_blocks' && item.stack)
    return Boolean(this.resize?.enabled() && block.resizeKey !== undefined && block.type === 'section' && !block.hasNoContent && (!stacked || block.resizeGlobal))
  }

  resizeSpan(block: GridElement<any>): number {
    if (!this.canResize(block) || block.resizeGlobal || block.resizeKey === undefined) return block.size
    return this.drag?.key === block.resizeKey && this.draftSpan !== null
      ? this.draftSpan
      : this.resize!.span(block.resizeKey, block.size)
  }

  startResize(event: PointerEvent, block: GridElement<any>) {
    if (block.resizeGlobal) {
      this.resize?.startGlobal(event)
      return
    }
    if (event.button !== 0 || this.drag || block.resizeKey === undefined) return
    const handle = event.currentTarget as HTMLElement
    const grid = handle.closest('.form-grid-layout') as HTMLElement | null
    if (!grid) return
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0
    const unit = (grid.clientWidth + gap) / 12
    if (!unit) return
    event.preventDefault()
    this.drag = { pointer: event.pointerId, x: event.clientX, span: this.resizeSpan(block), unit, key: block.resizeKey }
    handle.setPointerCapture(event.pointerId)
  }

  moveResize(event: PointerEvent, block: GridElement<any>) {
    if (block.resizeGlobal) {
      this.resize?.moveGlobal(event)
      return
    }
    if (this.drag?.pointer !== event.pointerId) return
    this.draftSpan = Math.max(1, Math.min(12, Math.round((this.drag.span + (event.clientX - this.drag.x) / this.drag.unit) * 10) / 10))
  }

  endResize(event: PointerEvent, block: GridElement<any>) {
    if (block.resizeGlobal) {
      this.resize?.finishGlobal(event)
      return
    }
    if (this.drag?.pointer !== event.pointerId) return
    const { key } = this.drag
    const span = this.draftSpan
    this.drag = null
    this.draftSpan = null
    if (span !== null) this.resize?.saveSpan(key, span)
  }

  cancelResize(event: PointerEvent, block: GridElement<any>) {
    if (block.resizeGlobal) {
      this.resize?.cancelGlobal(event)
      return
    }
    if (this.drag?.pointer !== event.pointerId) return
    this.drag = null
    this.draftSpan = null
  }

  resizeKey(delta: number, block: GridElement<any>) {
    if (block.resizeGlobal) {
      this.resize?.adjustGlobal(delta * 40)
      return
    }
    if (block.resizeKey === undefined) return
    this.resize?.saveSpan(block.resizeKey, Math.max(1, Math.min(12, this.resizeSpan(block) + delta)))
  }

  resetResize(block: GridElement<any>) {
    if (block.resizeGlobal) {
      this.resize?.resetGlobal()
      return
    }
    if (block.resizeKey !== undefined) this.resize?.saveSpan(block.resizeKey, null)
  }
}
</script>

<style lang="scss" scoped>
.form_container {
  padding: 0;
}
</style>
