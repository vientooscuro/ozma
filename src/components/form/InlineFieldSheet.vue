<template>
  <VueModal
    ref="modal"
    class="inline-field-sheet-modal"
    :name="uid"
    width="100%"
    height="auto"
    :pivot-y="1"
    focus-trap
    @before-close="onBeforeClose"
  >
    <section
      v-if="ready"
      class="inline-field-sheet"
      :aria-labelledby="headingId"
      @keydown.capture="$emit('editor-keydown', $event)"
    >
      <h2 :id="headingId">{{ label }}</h2>
      <div class="inline-field-sheet-body">
        <slot :autofocus="true" />
        <div v-if="error" class="inline-field-sheet-error" role="alert">
          {{ error }}
        </div>
      </div>
      <footer class="inline-field-sheet-actions">
        <b-button variant="outline-primary" @click="$emit('cancel')">
          {{ cancelLabel }}
        </b-button>
        <b-button variant="primary" @click="$emit('accept')">
          {{ applyLabel }}
        </b-button>
      </footer>
    </section>
  </VueModal>
</template>

<script lang="ts">
import { Component, Prop, Vue } from 'vue-property-decorator'
import { OverlayLayer } from '@/utils/overlay_stack'

@Component
export default class InlineFieldSheet extends Vue {
  @Prop({ type: String, required: true }) label!: string
  @Prop({ type: String, required: true }) applyLabel!: string
  @Prop({ type: String, required: true }) cancelLabel!: string
  @Prop({ type: String, default: null }) error!: string | null

  private overlayLayer = new OverlayLayer()
  private ready = false

  private get headingId(): string {
    return `${this.uid}-heading`
  }

  private async mounted() {
    this.$modal.show(this.uid)
    await this.$nextTick()

    const container = (this.$refs.modal as Vue | undefined)?.$el
    if (!(container instanceof HTMLElement)) return

    this.overlayLayer.raise(container)
    container
      .querySelector('.vm--modal')
      ?.setAttribute('aria-labelledby', this.headingId)
    this.ready = true
  }

  private beforeDestroy() {
    this.overlayLayer.release()
  }

  private onBeforeClose(event: { cancel: () => void }) {
    event.cancel()
    this.$emit('cancel')
  }
}
</script>

<style lang="scss" scoped>
.inline-field-sheet-modal ::v-deep > .vm--modal {
  top: auto !important;
  bottom: 0;
  left: 0 !important;
  border-radius: 1rem 1rem 0 0 !important;
  background: var(--bg-shell, var(--default-backgroundColor)) !important;
  width: 100% !important;
  max-height: 90dvh;
  color: var(--text-primary, var(--default-foregroundColor));
}

.inline-field-sheet {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 1rem max(1rem, env(safe-area-inset-bottom));
  max-height: 90dvh;

  h2 {
    margin: 0;
    font-size: 1.125rem;
  }
}

.inline-field-sheet-body {
  min-height: 0;
  overflow: auto;
}

.inline-field-sheet-actions {
  display: flex;
  flex: 0 0 auto;
  justify-content: flex-end;
  gap: 0.5rem;
}

.inline-field-sheet-error {
  padding-top: 0.25rem;
  color: var(--danger, var(--FailColor));
  font-size: 0.75rem;
}
</style>
