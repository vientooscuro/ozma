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
      @keyup.esc.stop="$emit('cancel')"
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
  border-radius: 12px 12px 0 0 !important;
  background: var(--surface-card, var(--default-backgroundColor)) !important;
  width: 100% !important;
  max-height: 90dvh;
  color: var(--text-primary, var(--default-foregroundColor));
}

.inline-field-sheet {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 16px max(16px, env(safe-area-inset-bottom));
  max-height: 90dvh;

  &::before {
    align-self: center;
    border-radius: 4px;
    background: var(--border-strong, var(--border-subtle));
    width: 36px;
    height: 4px;
    content: '';
  }

  h2 {
    margin: 0;
    color: var(--text-muted, var(--default-foregroundColor));
    font-weight: 500;
    font-size: 13px;
    line-height: 1.35;
  }
}

.inline-field-sheet-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.inline-field-sheet-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  flex: 0 0 auto;
  gap: 8px;

  ::v-deep .btn {
    min-height: 44px;
    font-size: 13px;
  }
}

.inline-field-sheet-error {
  padding-top: 0.25rem;
  color: var(--danger, var(--FailColor));
  font-size: 0.75rem;
}
</style>
