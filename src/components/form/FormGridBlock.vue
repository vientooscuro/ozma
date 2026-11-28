<i18n>
{
  "en": { "shared_section": "Shared section", "resize": "Drag to resize; double-click to reset" },
  "ru": { "shared_section": "общий блок", "resize": "Потяните, чтобы изменить ширину; двойной щелчок сбрасывает её" },
  "es": { "shared_section": "Sección compartida", "resize": "Arrastra para cambiar el ancho; doble clic para restablecer" }
}
</i18n>

<template>
  <b-col
    :id="anchor"
    :tabindex="anchor ? -1 : undefined"
    cols="12"
    :lg="blockContent.size"
    :class="[
      'form_grid_block__column',
      {
        'element-block': blockContent.type === 'element',
        'full-width-element': isFullWidth && blockContent.type === 'element',
        'form_grid_block__column--nested-view':
          blockContent.type === 'element' && blockContent.isUserView,
        'form_grid_block__column--empty': hasNoContent,
        'form-grid-stack':
          blockContent.type === 'section_with_sub_blocks' && blockContent.stack,
        'form-grid-field-inset':
          blockContent.type === 'section' && blockContent.inset,
      },
    ]"
    :style="
      firstLevel ? { '--form-grid-span': resizeSpan || blockContent.size || 12 } : undefined
    "
  >
    <div
      :class="[
        {
          first_level_grid_block: firstLevel,
          'has-sub-blocks':
            firstLevel && blockContent.type === 'section_with_sub_blocks',
          'has-no-content': hasNoContent,
          'only-nested-userview': singleUserViewSection,
          'form-grid-panel--nested-view': singleUserViewSection,
          'form-grid-panel--resizable': resizeEnabled,
        },
      ]"
    >
      <slot
        v-if="blockContent.type === 'element'"
        :element="blockContent.element"
      />
      <b-row
        v-else-if="blockContent.type === 'section'"
        class="form-grid-fields"
      >
        <FormGridBlock
          v-for="(subBlock, subBlockI) in blockContent.content"
          :key="subBlockI"
          v-slot="slotProps"
          :block-content="subBlock"
          :parent-full-width="isFullWidth"
        >
          <slot :element="slotProps.element" />
        </FormGridBlock>
      </b-row>
      <template v-else-if="blockContent.type === 'section_with_sub_blocks'">
        <template v-for="(subBlock, subBlockI) in blockContent.subBlocks">
          <component
            :is="subBlock.collapsible ? 'details' : 'div'"
            v-if="subBlock.hasCard"
            :key="subBlockI"
            class="form_sub_block"
            :class="{
              'form_sub_block--titled': subBlock.title,
              'form-grid-panel--nested-view': containsSingleView(
                subBlock.content,
              ),
            }"
            :style="
              !subBlock.title && containsSingleView(subBlock.content)
                ? sectionTitleStyle(subBlock.color)
                : undefined
            "
          >
            <component
              :is="subBlock.collapsible ? 'summary' : 'div'"
              v-if="subBlock.title"
              class="form_sub_block__title"
              :style="sectionTitleStyle(subBlock.color)"
            >
              <span class="form-sub-block-caption">
                <span class="form-sub-block-caption-text" :title="subBlock.title">
                  {{ subBlock.title }}
                </span>
              </span>
              <span v-if="subBlock.shared" class="editorial-shared-label">
                {{ $t('shared_section') }}
              </span>
              <AppIcon v-if="subBlock.collapsible" name="expand_more" />
            </component>
            <b-row
              class="form-grid-fields"
              :class="{ 'form-grid-fields--split': subBlock.splitColumns }"
            >
              <FormGridBlock
                v-for="(item, itemI) in subBlock.content"
                :key="itemI"
                v-slot="slotProps"
                :block-content="item"
                :parent-full-width="isFullWidth"
              >
                <slot :element="slotProps.element" />
              </FormGridBlock>
            </b-row>
            <div v-if="subBlock.shortcuts?.length" class="form-grid-shortcuts">
              <button
                v-for="shortcut in subBlock.shortcuts"
                :key="shortcut.target"
                type="button"
                :aria-controls="shortcut.target"
                @click="jumpToSection(shortcut.target)"
              >
                {{ shortcut.title }}
                <AppIcon name="arrow_downward" />
              </button>
            </div>
          </component>
          <!-- Elements without sub-block: rendered with standard background -->
          <div
            v-else
            :key="'inline-' + subBlockI"
            class="form_inline_block"
            :class="{
              'form-grid-panel--nested-view': containsSingleView(
                subBlock.content,
              ),
            }"
          >
            <b-row class="form-grid-fields">
              <FormGridBlock
                v-for="(item, itemI) in subBlock.content"
                :key="itemI"
                v-slot="slotProps"
                :block-content="item"
                :parent-full-width="isFullWidth"
              >
                <slot :element="slotProps.element" />
              </FormGridBlock>
            </b-row>
          </div>
        </template>
      </template>
      <div
        v-if="resizeEnabled"
        class="form-grid-resize"
        :class="{ 'form-grid-resize--card': !resizeGlobal }"
        role="separator"
        tabindex="0"
        aria-orientation="vertical"
        :aria-valuenow="resizeGlobal ? undefined : resizeSpan"
        :aria-valuemin="resizeGlobal ? undefined : 1"
        :aria-valuemax="resizeGlobal ? undefined : 12"
        :aria-label="$t('resize')"
        :title="$t('resize')"
        @pointerdown.stop="$emit('resize-start', $event)"
        @pointermove.stop="$emit('resize-move', $event)"
        @pointerup.stop="$emit('resize-end', $event)"
        @pointercancel.stop="$emit('resize-cancel', $event)"
        @lostpointercapture="$emit('resize-cancel', $event)"
        @dblclick.stop.prevent="$emit('resize-reset')"
        @keydown.left.stop.prevent="$emit('resize-key', -1)"
        @keydown.right.stop.prevent="$emit('resize-key', 1)"
        @keydown.delete.stop.prevent="$emit('resize-reset')"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M14 6 6 14M14 10l-4 4" />
        </svg>
      </div>
    </div>
  </b-col>
</template>

<script lang="ts">
import { Vue, Component, Prop } from 'vue-property-decorator'

import type { GridElement } from '@/components/form/FormGrid.vue'

const editorialSectionColors: Record<string, string> = {
  '99,120,200': 'blue',
  '20,184,166': 'teal',
  '168,85,247': 'violet',
  '234,179,8': 'amber',
  '217,119,87': 'clay',
  '16,185,129': 'green',
  '236,72,153': 'pink',
  '59,130,246': 'sky',
}

@Component({
  name: 'FormGridBlock',
})
export default class FormGridBlock extends Vue {
  @Prop({ type: Object }) blockContent!: GridElement<any>
  @Prop({ type: Boolean, default: false }) firstLevel!: boolean
  @Prop({ type: Boolean, default: false }) hasNoContent!: boolean
  @Prop({ type: Boolean, default: false }) singleUserViewSection!: boolean
  @Prop({ type: Boolean, default: false }) resizeEnabled!: boolean
  @Prop({ type: Number, default: 0 }) resizeSpan!: number
  @Prop({ type: Boolean, default: false }) resizeGlobal!: boolean
  // The form itself always spans the whole width, so first-level blocks start from `true`.
  @Prop({ type: Boolean, default: true }) parentFullWidth!: boolean

  // True when this block spans the whole form width, i.e. every block on the
  // way down from the form root takes all 12 columns.
  get isFullWidth(): boolean {
    return this.parentFullWidth && (this.resizeSpan || this.blockContent.size) === 12
  }

  get anchor(): string | undefined {
    return this.blockContent.type !== 'element'
      ? this.blockContent.anchor
      : undefined
  }

  jumpToSection(anchor: string): void {
    const target = this.$el.ownerDocument.getElementById(anchor)
    target?.scrollIntoView({ block: 'start' })
    target?.focus({ preventScroll: true })
  }

  containsSingleView(content: GridElement<unknown>[]): boolean {
    const [element] = content
    return (
      content.length === 1 &&
      element.type === 'element' &&
      element.isUserView === true
    )
  }

  sectionTitleStyle(color?: string): Record<string, string> {
    if (!color) return {}
    const channels = /^rgba\((\d+,\d+,\d+),0?\.(?:09|10?|11|12|13)\)$/i.exec(
      color.replace(/\s/g, ''),
    )?.[1]
    const tint = channels && editorialSectionColors[channels]
    return {
      '--form-section-color': tint
        ? `var(--editorial-section-${tint}, ${color})`
        : color,
      ...(tint === 'blue' && {
        '--shared-label-background': 'var(--editorial-chip-blue)',
        '--shared-label-color': 'var(--link)',
      }),
    }
  }
}
</script>

<style lang="scss" scoped>
.form-grid-panel--resizable {
  position: relative;
}

.form-grid-resize {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 3;
  border-radius: 3px;
  width: 18px;
  height: 18px;
  color: var(--text-muted);
  cursor: ew-resize;
  touch-action: none;
  opacity: 0.55;

  svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 1.4;
  }

  &:hover,
  &:focus-visible {
    color: var(--border-focus, var(--primary));
    opacity: 1;
  }
}

@media (width < 992px) {
  .form-grid-resize--card {
    display: none;
  }
}

.form_grid_block__column {
  padding-right: 0;
  padding-bottom: 0;
  padding-left: 0;

  &:not(:last-child) {
    margin-bottom: 0.625rem;
  }

  &.element-block.col-lg-12 ::v-deep .col-12 {
    padding: 0;

    .border-label {
      margin-right: 0;
      margin-left: 0.5rem;
    }
  }
}

.first_level_grid_block {
  border-radius: 0.75rem;
  background: var(--backgroundColor);
  padding: 1.25rem;
  height: 100%;

  @include mobile {
    padding: 1.25rem 0.75rem 0.75rem 0.75rem;
  }

  // Remove box shadow from nested .first_level_grid_block
  .first_level_grid_block {
    box-shadow: none;
  }

  &:not(.only-nested-userview) {
    ::v-deep .nested-userview {
      margin-top: 0.5rem;
      margin-bottom: 0.25rem;
      border: 1px solid var(--default-borderColor);
      border-radius: 0.625rem;
      overflow: hidden;
    }
  }

  &.has-sub-blocks {
    box-shadow: none;
    border: none;
    border-radius: 0;
    background: transparent;
    padding: 0;
  }
}

.form_inline_block {
  margin-bottom: 0.75rem;
  border-radius: 0.75rem;
  background: var(--backgroundColor);
  padding: 1.25rem;

  @include mobile {
    padding: 1.25rem 0.75rem 0.75rem 0.75rem;
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.form_sub_block {
  --form-sub-block-padding: var(--form-card-padding, 1.5rem);

  margin-bottom: 0.75rem;
  border: 1px solid var(--default-borderColor);
  border-radius: 1.5rem;
  background: var(--backgroundColor) !important;
  padding: var(--form-sub-block-padding);

  @include mobile {
    --form-sub-block-padding: var(--form-card-padding, 1rem 0.75rem 0.75rem);
  }

  &:last-child {
    margin-bottom: 0;
  }
}

.form-sub-block-caption {
  min-width: 0;
}

.form-sub-block-caption-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.form_sub_block__title {
  --form-section-tint: color-mix(
    in srgb,
    var(--form-section-color, transparent) 32%,
    transparent
  );

  margin-bottom: 1.25rem;
  box-shadow: 0 0 0 0.25rem var(--form-section-tint, transparent);
  border-radius: 0.375rem;
  background-color: var(--form-section-tint, transparent);
  padding-bottom: 0;
  color: var(--default-foregroundDarkerColor);
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;

  @supports (color: rgb(from red r g b / 20%)) {
    --form-section-tint: rgb(
      from var(--form-section-color) r g b /
        min(alpha, var(--form-section-tint-strength, 0.16))
    );
  }
}

.has-no-content {
  display: none;
}

.only-nested-userview {
  padding: 0;
}

.row {
  margin: 0;
}

/* A nested user view stretched across the whole form width keeps its header
   (title, search, buttons) pinned while its content scrolls away. */
.form_grid_block__column.full-width-element {
  ::v-deep .nested-userview {
    /* `clip` instead of `hidden`: it still cuts the rounded corners, but
       doesn't become a scroll container, which would kill the sticky header.
       `hidden` stays as a fallback for browsers without `clip`. */
    overflow: hidden;
    overflow: clip;
  }

  ::v-deep .nested-userview > .header-panel {
    position: sticky;
    top: 0;
    /* Above the table's own sticky cells and dropdowns (up to 31). */
    z-index: 32;
    background: var(--backgroundColor);
  }

  /* The table's column headers are sticky too, but they resolve against the
     nearest scroll container, so nothing between them and the page may be one.
     A table wider than the form has to keep its own horizontal scroll, which
     makes the wrapper a scroll container again; Table.vue then follows the
     page scroll by hand and moves the sticky `top` of the headers (a
     transform would cut their backdrop blur off from the rows). Views with
     `control_height` whose content overflows the box scroll inside it and
     are left alone. */
  ::v-deep .nested-userview:not(.fixed-height) {
    .userview-wrapper,
    .userview-overlay,
    .table-wrapper:not(.horizontal-overflow) {
      overflow: visible;
    }

    .table-wrapper:not(.horizontal-overflow) th {
      top: calc(var(--nested-header-height, 0px) - 1px);
    }

    .table-wrapper.editorial-table:not(.horizontal-overflow) {
      > .button-container {
        top: var(--nested-header-height, 0px);
      }

      th {
        top: calc(var(--nested-header-height, 0px) + var(--nested-add-height, 0px) - 1px);
      }
    }

    .table-wrapper.editorial-table > .button-container {
      z-index: 21;
      background: var(--surface-card);
    }

    .table-wrapper.horizontal-overflow {
      --pinned-headers: 1;

      th {
        top: var(--pinned-header-offset, -1px);
      }

      &.editorial-table > .button-container {
        top: calc(var(--pinned-header-offset, -1px) - var(--nested-add-height, 0px));
      }

      /* Follow the page scroll on the compositor: as the wrapper exits the
         scrollport (inset by the header panel), the headers move down by the
         same distance, starting when the table's top reaches the panel and
         stopping at the table's end. Table.vue sets the three lengths. */
      @supports (animation-timeline: view()) {
        view-timeline: --pinned-table block;
        view-timeline-inset: calc(var(--nested-header-height, 0px) - 1px) auto;

        th {
          animation: pinned-header linear both;
          animation-timeline: --pinned-table;
          /* `exit-crossing`, not `exit`: for a wrapper taller than the
             scrollport `exit` only starts once its bottom edge is in view. */
          animation-range: exit-crossing var(--pinned-header-start, 0px)
            exit-crossing var(--pinned-header-end, 0px);
        }

        &.editorial-table > .button-container {
          top: 0;
          animation: pinned-header linear both;
          animation-timeline: --pinned-table;
          animation-range: exit-crossing var(--pinned-header-start, 0px)
            exit-crossing var(--pinned-header-end, 0px);
        }
      }
    }
  }
}

@keyframes pinned-header {
  from {
    transform: translateY(0);
  }

  to {
    transform: translateY(var(--pinned-header-max, 0px));
  }
}
</style>
