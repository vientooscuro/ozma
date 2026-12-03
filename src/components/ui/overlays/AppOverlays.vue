<template>
  <DialogWindow
    v-for="currentMessage in visibleMessages"
    :key="currentMessage.id"
    v-bind="currentMessage.options"
    initially-open
    :ok-only="!currentMessage.confirm"
    @ok="finishMessageBox(currentMessage, true)"
    @cancel="finishMessageBox(currentMessage, false)"
    @hidden="finishMessageBox(currentMessage, null)"
  >
    {{ currentMessage.message }}
  </DialogWindow>

  <ToastProvider :duration="5000">
    <ToastRoot
      v-for="item in toasts"
      :id="item.options.id"
      :key="item.key"
      as="div"
      class="ui-toast oz:mb-2"
      :class="[
        item.options.toastClass,
        item.options.variant && `ui-toast--${item.options.variant}`,
        { 'ui-toast--solid': item.options.solid },
      ]"
      :duration="
        item.options.noAutoHide ? Infinity : item.options.autoHideDelay
      "
      @update:open="!$event && dismissToast(item.key)"
    >
      <div class="ui-toast-header">
        <ToastTitle as="strong" class="oz:me-auto">{{
          item.options.title
        }}</ToastTitle>
        <ToastClose type="button" class="ui-toast-close" aria-label="Close"
          >×</ToastClose
        >
      </div>
      <ToastDescription as="div" class="ui-toast-body">{{
        item.message
      }}</ToastDescription>
    </ToastRoot>
    <ToastViewport
      as="div"
      class="ui-toast-viewport oz:fixed oz:end-2 oz:top-2 oz:m-0 oz:w-87.5 oz:max-w-[calc(100vw-1rem)] oz:p-0"
    />
  </ToastProvider>

  <TooltipProvider>
    <TooltipRoot
      v-if="activeTooltip"
      :key="activeTooltip.id"
      :open="true"
      disable-hoverable-content
      @update:open="!$event && hideTooltip()"
    >
      <TooltipPortal>
        <TooltipContent
          class="ui-tooltip"
          :side="activeTooltip.side"
          :side-offset="4"
          :collision-padding="8"
          :reference="activeTooltip.target"
        >
          <span :id="activeTooltip.id" class="ui-tooltip-body oz:block">{{
            activeTooltip.title
          }}</span>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

<script setup lang="ts">
import {
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
} from 'reka-ui'
import { computed } from 'vue'
import DialogWindow from './DialogWindow.vue'
import {
  dismissToast,
  finishMessageBox,
  messageBoxes,
  toasts,
} from './services'
import { activeTooltip, hideTooltip } from './tooltip'
import './styles.css'

const visibleMessages = computed(() => messageBoxes.slice(0, 1))
</script>
