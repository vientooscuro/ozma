<template>
  <!-- eslint-disable vue/v-on-event-hyphenation -->
  <popper
    ref="popup"
    trigger="clickToOpen"
    transition="ozma-popover"
    enter-active-class="ozma-popover-enter-active"
    leave-active-class="ozma-popover-leave-active"
    :visible-arrow="false"
    :options="{
      placement: listItem ? 'right-start' : 'bottom-end',
      positionFixed: true,
      modifiers: {
        offset: { offset: listItem ? '0, 5' : '0, 10' },
        // Nested poppers cannot appear outside the parent element if overflow is enabled.
        preventOverflow: { enabled: !listItem, boundariesElement: 'viewport' },
        hide: { enabled: !listItem },
      },
    }"
    :disabled="!show"
    :force-show="show"
    @document-click="onDocumentClick"
    @escape="onDocumentClick"
  >
    <div class="popper oz:shadow-[0_.5rem_1rem_rgb(0_0_0/.15)]!">
      <ButtonList
        :buttons="button.buttons"
        @button-click="onInnerButtonClick"
        @goto="$emit('goto', $event)"
      />
    </div>
    <template #reference>
      <ButtonView
        :list-item="listItem"
        :button="button"
        @click.capture="onReferenceClick"
      />
    </template>
  </popper>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import Popper from '@/components/common/OzmaPopper.vue'

import type { IButton, IButtonGroup } from '@/components/buttons/buttons'
import ButtonView from '@/components/buttons/ButtonView.vue'
import ButtonList from '@/components/buttons/ButtonList.vue'

@Component({
  emits: ['button-click', 'goto'],
  components: {
    ButtonView,
    ButtonList,
    Popper,
  },
})
export class ButtonsPanel extends Vue {
  @Prop({ type: Object, required: true }) button!: IButtonGroup
  @Prop({ type: Boolean, default: false }) listItem!: boolean

  show = false

  onReferenceClick() {
    this.show = !this.show
  }

  onDocumentClick() {
    this.show = false
  }

  onInnerButtonClick(button: IButton) {
    this.$emit('button-click', button)

    if (!button.keepButtonGroupOpened) {
      this.show = false
    }
  }
}

export default toNative(ButtonsPanel)
</script>

<style lang="scss" scoped>
.popper {
  border: none;
  border-radius: 0.5rem;
}

.ui-list {
  max-height: 60vh;
  overflow-y: auto;
}
</style>
