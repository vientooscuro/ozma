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
      >
        <slot :element="slotProps.element" />
      </FormGridBlock>
    </b-row>
  </b-container>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'

import FormGridBlock from '@/components/form/FormGridBlock.vue'

export interface IGridBase {
  size: number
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
}
</script>

<style lang="scss" scoped>
.form_container {
  padding: 0;
}
</style>
