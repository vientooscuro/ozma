<i18n>
  {
    "en": {
      "sort": "Sort",
      "column": "Column",
      "direction": "Direction",
      "asc": "Ascending",
      "desc": "Descending",
      "no_sort": "No sort",
      "reset": "Reset"
    },
    "ru": {
      "sort": "Сортировка",
      "column": "Колонка",
      "direction": "Направление",
      "asc": "По возрастанию",
      "desc": "По убыванию",
      "no_sort": "Без сортировки",
      "reset": "Сбросить"
    },
    "es": {
      "sort": "Ordenar",
      "column": "Columna",
      "direction": "Dirección",
      "asc": "Ascendente",
      "desc": "Descendente",
      "no_sort": "Sin orden",
      "reset": "Restablecer"
    }
  }
</i18n>

<template>
  <popper
    ref="popup"
    trigger="clickToOpen"
    transition="ozma-popover"
    enter-active-class="ozma-popover-enter-active"
    leave-active-class="ozma-popover-leave-active"
    :visible-arrow="false"
    :options="{
      placement: 'bottom-end',
      positionFixed: true,
      modifiers: {
        offset: { offset: '0, 10' },
        preventOverflow: { enabled: true, boundariesElement: 'viewport' },
        hide: { enabled: true },
        computeStyle: { gpuAcceleration: false },
      },
    }"
    :disabled="!visible"
    :force-show="visible"
    @document-click="visible = false"
    @escape="visible = false"
  >
    <div class="popper oz:shadow-[0_.5rem_1rem_rgb(0_0_0/.15)]!">
      <div class="sort-editor">
        <div class="sort-editor-body">
          <div class="sort-field">
            <label class="sort-label">{{ $t('column') }}</label>
            <select
              v-model="selectedColumn"
              class="sort-select ui-input ui-input--sm"
              @change="onColumnChange"
            >
              <option :value="null">{{ $t('no_sort') }}</option>
              <option
                v-for="col in columns"
                :key="col.index"
                :value="col.index"
              >
                {{ $ustOrEmpty(col.caption) }}
              </option>
            </select>
          </div>
          <div v-if="selectedColumn !== null" class="sort-field">
            <label class="sort-label">{{ $t('direction') }}</label>
            <select
              v-model="selectedAsc"
              class="sort-select ui-input ui-input--sm"
              @change="onAscChange"
            >
              <option :value="true">{{ $t('asc') }}</option>
              <option :value="false">{{ $t('desc') }}</option>
            </select>
          </div>
        </div>
        <div class="footer">
          <UiButton variant="outline-secondary" size="sm" @click="reset">
            {{ $t('reset') }}
          </UiButton>
        </div>
      </div>
    </div>
    <template #reference>
      <ButtonItem class="sort-button" :button="button" />
    </template>
  </popper>
</template>

<script lang="ts">
import { toNative, Vue, Component, Prop, Watch } from 'vue-facing-decorator'
import Popper from '@/components/common/OzmaPopper.vue'

import { outlinedInterfaceButtonVariant } from '@/utils_colors'
import { Button } from './buttons/buttons'
import ButtonItem from './buttons/ButtonItem.vue'
import { UserString } from '@/state/translations'

export interface ISortColumn {
  index: number
  caption: UserString
}

export interface ISortEditorProps {
  columns: ISortColumn[]
  sortColumn: number | null
  sortAsc: boolean
  onSort: (column: number | null, asc: boolean) => void
}

@Component({ components: { ButtonItem, Popper } })
export class SortEditor extends Vue {
  @Prop({ type: Object, required: true }) sortEditorProps!: ISortEditorProps

  visible = false
  selectedColumn: number | null = null
  selectedAsc = true

  get columns() {
    return this.sortEditorProps.columns
  }

  @Watch('sortEditorProps.sortColumn')
  onExternalSortColumnChanged() {
    this.selectedColumn = this.sortEditorProps.sortColumn
  }

  @Watch('sortEditorProps.sortAsc')
  onExternalSortAscChanged() {
    this.selectedAsc = this.sortEditorProps.sortAsc
  }

  mounted() {
    this.selectedColumn = this.sortEditorProps.sortColumn
    this.selectedAsc = this.sortEditorProps.sortAsc
  }

  onColumnChange() {
    if (this.selectedColumn === null) {
      this.sortEditorProps.onSort(null, true)
    } else {
      this.sortEditorProps.onSort(this.selectedColumn, this.selectedAsc)
    }
  }

  onAscChange() {
    if (this.selectedColumn !== null) {
      this.sortEditorProps.onSort(this.selectedColumn, this.selectedAsc)
    }
  }

  get button(): Button {
    return {
      type: 'callback',
      variant: outlinedInterfaceButtonVariant,
      icon: 'swap_vert',
      caption: this.$t('sort').toString(),
      tooltip: '',
      callback: () => {
        this.visible = !this.visible
      },
    }
  }

  reset() {
    this.selectedColumn = null
    this.selectedAsc = true
    this.sortEditorProps.onSort(null, true)
  }
}

export default toNative(SortEditor)
</script>

<style lang="scss" scoped>
.popper {
  border-radius: 1rem;
}

.sort-editor {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem 0.75rem 1rem;
  width: min(20rem, 90vw);
}

.sort-editor-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.sort-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.sort-label {
  margin: 0;
  color: var(--default-foregroundDarkerColor);
  font-size: 0.8rem;
}

.sort-select {
  border-radius: 0.5rem;
}

.footer {
  display: flex;
  justify-content: flex-end;
}
</style>
