<template>
  <span
    v-if="button.icon"
    :class="['icon', iconType === 'emoji' ? 'emoji-icon' : 'material-icons']"
    >{{ button.icon }}</span
  >
  <span
    v-else-if="listItem && phantomIcon"
    v-visible="false"
    class="material-icons"
    >arrow_right</span
  >

  <span
    v-if="button.caption || listItem"
    :class="[listItem ? 'oz:mx-2!' : 'button-caption']"
    >{{ button.caption ? $ustOrEmpty(button.caption) : undefined }}</span
  >

  <span
    v-if="button.caption && button.type == 'button-group'"
    class="material-icons oz:ml-auto! dropdown-icon"
    >arrow_right</span
  >

  <span v-if="!button.caption">&#8203;</span>
</template>

<script lang="ts">
import { toNative, Component, Vue, Prop } from 'vue-facing-decorator'
import type { Button } from '@/components/buttons/buttons'
import { getIconType } from '@/utils'

@Component
export class ButtonContent extends Vue {
  @Prop({ type: Object, required: true }) button!: Button
  @Prop({ type: Boolean, default: false }) listItem!: boolean
  @Prop({ type: Boolean, default: false }) phantomIcon!: boolean

  get iconType() {
    return getIconType(this.button.icon)
  }
}

export default toNative(ButtonContent)
</script>

<style lang="scss" scoped>
.dropdown-icon {
  margin: -0.1rem 0;
  line-height: 0;
}
</style>
