<template>
  <!-- eslint-disable vue/v-on-event-hyphenation -->
  <!-- Mobile: a nested popper has nowhere to go sideways and gets clipped by
       the viewport, so menu entries expand in place as an accordion instead. -->
  <div
    v-if="inline"
    :class="[
      'inline-group',
      { 'inline-group--open': show, 'inline-group--no-anim': !animationsEnabled },
    ]"
  >
    <ButtonView
      ref="reference"
      class="inline-group__header"
      :list-item="listItem"
      :button="button"
      :aria-expanded="show ? 'true' : 'false'"
      @click.capture="onReferenceClick"
    />
    <transition
      :name="transitionName"
      @before-enter="onSubmenuBeforeEnter"
      @enter="onSubmenuEnter"
      @after-enter="onSubmenuAfterEnter"
      @before-leave="onSubmenuBeforeLeave"
      @leave="onSubmenuLeave"
      @after-leave="onSubmenuAfterLeave"
    >
      <div v-if="show" class="inline-group__body">
        <ButtonList
          :buttons="button.buttons"
          @button-click="onInnerButtonClick"
          @goto="$emit('goto', $event)"
        />
      </div>
    </transition>
  </div>

  <popper
    v-else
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
  >
    <div ref="content" class="popper shadow">
      <ButtonList
        :buttons="button.buttons"
        @button-click="onInnerButtonClick"
        @goto="$emit('goto', $event)"
      />
    </div>
    <!-- eslint-disable vue/no-deprecated-slot-attribute -->
    <ButtonView
      ref="reference"
      slot="reference"
      :list-item="listItem"
      :button="button"
      @click.capture="onReferenceClick"
    />
  </popper>
</template>

<script lang="ts">
import { Component, Vue, Prop } from 'vue-property-decorator'
import { namespace } from 'vuex-class'
import Popper from '@/components/common/OzmaPopper.vue'

import type { IButton, IButtonGroup } from '@/components/buttons/buttons'
import type { IThemeRef } from '@/utils_colors'
import type { CurrentSettings } from '@/state/settings'
import { isGlass2Theme } from '@/utils/glass2'
import ButtonView from '@/components/buttons/ButtonView.vue'
import ButtonList from '@/components/buttons/ButtonList.vue'

const settings = namespace('settings')

@Component({
  components: {
    ButtonView,
    ButtonList,
    Popper,
  },
})
export default class ButtonsPanel extends Vue {
  @Prop({ type: Object, required: true }) button!: IButtonGroup
  @Prop({ type: Boolean, default: false }) listItem!: boolean

  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null
  @settings.State('current') currentSettings!: CurrentSettings

  private show = false
  private closeTimer: number | null = null

  /* On mobile there is no room for a side-anchored nested popper, so entries
     inside a menu list expand inline. Toolbar dropdowns keep the popper. */
  private get inline(): boolean {
    return this.listItem && this.$isMobile
  }

  private get animationsEnabled(): boolean {
    return this.currentSettings.getEntry('ui_animations_enabled', Boolean, true)
  }

  private get transitionName(): string {
    return this.animationsEnabled ? 'inline-submenu' : 'inline-submenu-none'
  }

  /* Nested menu entries (Тема, Язык…) open their submenu on hover in the
     new glass themes; top-level toolbar groups stay click-only. */
  private get hoverEnabled(): boolean {
    return (
      this.listItem && !this.$isMobile && isGlass2Theme(this.currentThemeRef)
    )
  }

  /* Bound in mounted(): arrow class properties capture the wrong `this`
     under vue-class-component, and raw method references trip
     @typescript-eslint/unbound-method. */
  private hoverListeners: {
    enter: () => void
    contentEnter: () => void
    leave: () => void
  } | null = null

  private outsideClickListener: ((event: MouseEvent) => void) | null = null

  mounted() {
    if (this.inline) {
      // The popper's own `document-click` is unavailable inline, so collapse
      // the accordion whenever the tap lands elsewhere — including when the
      // whole menu is dismissed, which otherwise leaves it expanded.
      this.outsideClickListener = (event: MouseEvent) =>
        this.onOutsideClick(event)
      document.addEventListener('click', this.outsideClickListener)
      return
    }

    this.hoverListeners = {
      enter: () => this.onHoverEnter(),
      contentEnter: () => this.onContentEnter(),
      leave: () => this.onHoverLeave(),
    }
    const ref = (this.$refs.reference as Vue | undefined)?.$el
    const content = this.$refs.content as HTMLElement | undefined
    ref?.addEventListener('mouseenter', this.hoverListeners.enter)
    ref?.addEventListener('mouseleave', this.hoverListeners.leave)
    content?.addEventListener('mouseenter', this.hoverListeners.contentEnter)
    content?.addEventListener('mouseleave', this.hoverListeners.leave)
  }

  beforeDestroy() {
    this.cancelScheduledClose()
    if (this.outsideClickListener) {
      document.removeEventListener('click', this.outsideClickListener)
      this.outsideClickListener = null
    }
    if (!this.hoverListeners) return
    const ref = (this.$refs.reference as Vue | undefined)?.$el
    const content = this.$refs.content as HTMLElement | undefined
    ref?.removeEventListener('mouseenter', this.hoverListeners.enter)
    ref?.removeEventListener('mouseleave', this.hoverListeners.leave)
    content?.removeEventListener('mouseenter', this.hoverListeners.contentEnter)
    content?.removeEventListener('mouseleave', this.hoverListeners.leave)
  }

  private onOutsideClick(event: MouseEvent) {
    if (!this.show) return
    const target = event.target
    if (target instanceof Node && this.$el.contains(target)) return
    this.show = false
  }

  private onHoverEnter() {
    if (!this.hoverEnabled) return
    this.cancelScheduledClose()
    this.show = true
  }

  private onContentEnter() {
    if (!this.hoverEnabled) return
    this.cancelScheduledClose()
  }

  private onHoverLeave() {
    if (!this.hoverEnabled) return
    this.cancelScheduledClose()
    this.closeTimer = window.setTimeout(() => {
      this.show = false
      this.closeTimer = null
    }, 250)
  }

  private cancelScheduledClose() {
    if (this.closeTimer !== null) {
      window.clearTimeout(this.closeTimer)
      this.closeTimer = null
    }
  }

  /* Animating to/from `auto` needs an explicit pixel height, and the start
     value has to be flushed (offsetHeight) before the end value is set,
     otherwise the browser collapses both into a single style change. */
  private onSubmenuBeforeEnter(el: HTMLElement) {
    if (!this.animationsEnabled) return
    el.style.overflow = 'hidden'
    el.style.height = '0px'
  }

  private onSubmenuEnter(el: HTMLElement) {
    if (!this.animationsEnabled) return
    const target = el.scrollHeight
    void el.offsetHeight
    el.style.height = `${target}px`
  }

  private onSubmenuAfterEnter(el: HTMLElement) {
    el.style.height = ''
    el.style.overflow = ''
    // The submenu may have opened below the fold of the scrollable menu.
    el.scrollIntoView?.({ block: 'nearest' })
  }

  private onSubmenuBeforeLeave(el: HTMLElement) {
    if (!this.animationsEnabled) return
    el.style.overflow = 'hidden'
    el.style.height = `${el.scrollHeight}px`
  }

  private onSubmenuLeave(el: HTMLElement) {
    if (!this.animationsEnabled) return
    void el.offsetHeight
    el.style.height = '0px'
  }

  private onSubmenuAfterLeave(el: HTMLElement) {
    el.style.height = ''
    el.style.overflow = ''
  }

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
</script>

<style lang="scss" scoped>
.popper {
  border: none;
  border-radius: 0.5rem;
}

.list-group {
  max-height: 60vh;
  overflow-y: auto;
}

/* ── Inline (mobile) submenu ── */

.inline-group {
  display: block;
  width: 100%;
}

.inline-group__body {
  overflow: hidden;
}

.inline-submenu-enter-active,
.inline-submenu-leave-active {
  transition:
    height 0.22s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.16s ease;
}

.inline-submenu-enter,
.inline-submenu-leave-to {
  opacity: 0;
}

.inline-group__header ::v-deep .dropdown-icon {
  transition: transform 0.2s ease;
}

.inline-group--open > .inline-group__header ::v-deep .dropdown-icon {
  transform: rotate(90deg);
}

.inline-group--no-anim ::v-deep .dropdown-icon {
  transition: none;
}

/* The nested list is part of the parent menu's flow now: it must not open
   its own scroll area, and it is indented with a rail to read as a child. */
.inline-group__body ::v-deep .list-group {
  position: relative;
  max-height: none;
  overflow-y: visible;
  padding-left: 1.5rem;
}

.inline-group__body ::v-deep .list-group::before {
  content: '';
  position: absolute;
  top: 0.15rem;
  bottom: 0.15rem;
  left: 0.75rem;
  width: 1px;
  border-radius: 1px;
  background-color: currentColor;
  opacity: 0.15;
}
</style>
