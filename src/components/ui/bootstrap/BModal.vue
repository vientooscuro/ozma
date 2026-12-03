<template>
  <DialogRoot :open="open" @update:open="open = $event">
    <DialogPortal>
      <div
        v-if="open"
        class="oz:fixed oz:inset-0 oz:pointer-events-none"
        :style="{ zIndex }"
      >
        <DialogOverlay class="modal-backdrop show oz:pointer-events-auto" />
        <div
          v-bind="$attrs"
          :id="id"
          class="modal show ozma-bootstrap-modal oz:pointer-events-none"
          :class="modalClass"
        >
          <div
            ref="dialog"
            class="modal-dialog"
            :class="[dialogClass, { 'modal-dialog-centered': centered }]"
          >
            <DialogContent
              class="modal-content oz:pointer-events-auto"
              :class="contentClass"
              @close-auto-focus="restoreFocus"
              @pointer-down-outside="canDismiss"
              @escape-key-down="
                !isTopOverlayLayer(layer) && $event.preventDefault()
              "
            >
              <div v-if="title" class="modal-header">
                <DialogTitle class="modal-title" as="h5">{{
                  title
                }}</DialogTitle>
                <button
                  type="button"
                  class="close"
                  :aria-label="cancelTitle"
                  @click="hide"
                >
                  ×
                </button>
              </div>
              <DialogTitle v-else class="oz:sr-only">{{ okTitle }}</DialogTitle>

              <DialogDescription as="div" class="modal-body" :class="bodyClass">
                <slot />
              </DialogDescription>
              <div v-if="!hideFooter" class="modal-footer" :class="footerClass">
                <slot
                  name="modal-footer"
                  :cancel="cancel"
                  :ok="ok"
                  :hide="hide"
                >
                  <BButton
                    v-if="!okOnly"
                    :variant="cancelVariant"
                    @click="cancel"
                  >
                    {{ cancelTitle }}
                  </BButton>
                  <BButton :variant="okVariant" @click="ok">{{
                    okTitle
                  }}</BButton>
                </slot>
              </div>
            </DialogContent>
          </div>
        </div>
      </div>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import { inject, onBeforeUnmount, provide, ref, watch } from 'vue'
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'
import {
  closeOverlayLayer,
  containsOverlayTarget,
  createOverlayLayer,
  isTopOverlayLayer,
  openOverlayLayer,
  overlayParent,
} from '../../modal/overlayLayers'
import { BButton } from './controls'
import { registerModal, type BvMsgBoxOptions } from './services'

defineOptions({ inheritAttrs: false })

interface Props extends BvMsgBoxOptions {
  id?: string
  lazy?: boolean
  hideFooter?: boolean
  okOnly?: boolean
  initiallyOpen?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  okTitle: 'OK',
  cancelTitle: 'Cancel',
  okVariant: 'primary',
  cancelVariant: 'secondary',
})

const emit = defineEmits<{
  ok: []
  cancel: []
  hidden: []
}>()

const open = ref(props.initiallyOpen)
const layer = createOverlayLayer(inject(overlayParent, undefined))
provide(overlayParent, layer)
const dialog = ref<HTMLElement | null>(null)
const zIndex = ref(0)
let returnFocus = props.initiallyOpen ? focusedElement() : undefined

function focusedElement() {
  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : undefined
}

function show() {
  if (open.value) return

  returnFocus = focusedElement()
  open.value = true
}

function hide() {
  open.value = false
}

function ok() {
  emit('ok')
  hide()
}

function cancel() {
  emit('cancel')
  hide()
}

function restoreFocus(event: Event) {
  if (!returnFocus?.isConnected) return

  event.preventDefault()
  returnFocus.focus({ preventScroll: true })
}

function canDismiss(event: CustomEvent<{ originalEvent: PointerEvent }>) {
  if (
    !isTopOverlayLayer(layer) ||
    containsOverlayTarget(layer, event.detail.originalEvent.target)
  ) {
    event.preventDefault()
  }
}

watch(
  open,
  (visible) => {
    if (visible) {
      zIndex.value = openOverlayLayer(layer)
    } else {
      closeOverlayLayer(layer)
    }
  },
  { immediate: true, flush: 'sync' },
)

watch(
  dialog,
  (node) => {
    layer.element = node ?? undefined
  },
  { flush: 'post' },
)

onBeforeUnmount(() => closeOverlayLayer(layer))

watch(
  () => props.id,
  (id, _previous, onCleanup) => {
    if (id) onCleanup(registerModal(id, { show, hide }))
  },
  { immediate: true },
)

watch(
  open,
  (visible) => {
    if (!visible) emit('hidden')
  },
  { flush: 'post' },
)

defineExpose({ show, hide })
</script>
