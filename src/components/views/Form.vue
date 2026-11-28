<i18n>
    {
        "en": {
            "item_not_found": "Record not found",
            "delete": "Delete record",
            "delete_confirmation": "Are you sure want to delete this record?",
            "ok": "OK",
            "cancel": "Cancel",
            "yes": "Yes",
            "no": "No",
            "all_changes_saved": "All changes saved",
            "inline_edit_hint": "Double-click a value to edit it",
            "inline_edit_touch_hint": "Double-tap a value to edit it",
            "unsaved_changes": "Unsaved changes",
            "saving_changes": "Saving changes",
            "save_failed": "Changes could not be saved",
            "student_passport_no": "Series and number",
            "student_bonus": "Accumulated 5% bonus",
            "student_last_tg_touch": "Last Telegram contact",
            "student_archive": "Archive – fields no longer shown"
        },
        "ru": {
            "item_not_found": "Запись не найдена",
            "delete": "Удалить запись",
            "delete_confirmation": "Вы действительно хотите удалить эту запись?",
            "ok": "ОК",
            "cancel": "Отмена",
            "yes": "Да",
            "no": "Нет",
            "all_changes_saved": "Все изменения сохранены",
            "inline_edit_hint": "Двойной клик по значению – изменить его",
            "inline_edit_touch_hint": "Двойной тап по значению – изменить его",
            "unsaved_changes": "Есть несохранённые изменения",
            "saving_changes": "Сохранение изменений",
            "save_failed": "Не удалось сохранить изменения",
            "student_passport_no": "Серия и номер",
            "student_bonus": "Накопленный бонус 5 %",
            "student_last_tg_touch": "Последнее касание в тг",
            "student_archive": "Архив – поля, которые больше не видим"
        },
        "es": {
            "item_not_found": "El registro no está encontrado",
            "delete": "Eliminar el registro",
            "delete_confirmation": "¿Está seguro de que desea eliminar este registro?",
            "ok": "OK",
            "cancel": "Cancelar",
            "yes": "Sí",
            "no": "No",
            "all_changes_saved": "Todos los cambios guardados",
            "inline_edit_hint": "Haz doble clic en un valor para editarlo",
            "inline_edit_touch_hint": "Toca dos veces un valor para editarlo",
            "unsaved_changes": "Cambios sin guardar",
            "saving_changes": "Guardando cambios",
            "save_failed": "No se pudieron guardar los cambios",
            "student_passport_no": "Serie y número",
            "student_bonus": "Bono acumulado del 5 %",
            "student_last_tg_touch": "Último contacto por Telegram",
            "student_archive": "Archivo – campos que ya no se muestran"
        }
    }
</i18n>

<template>
  <div
    :class="[
      'view-form',
      { 'contains-only-one-iframe': containsOnlyOneIframe },
      { 'animations-disabled': !uiAnimationsEnabled },
      { 'has-full-width-nested-userview': hasFullWidthNestedUserView },
      { 'view-form--editorial-record': inlinePresentation && isRoot },
      {
        'view-form--editorial-create':
          inlinePresentation && isRoot && uv.args.args === null,
      },
      { 'editorial-student-v2': editorialStudentV2 },
      { 'editorial-student-marketing': editorialStudentMarketing },
    ]"
  >
    <Errorbox
      v-if="rowPositions.length === 0 && firstRow === null"
      :message="$t('item_not_found')"
    />
    <template v-else>
      <b-modal
        :id="$id('confirmDelete')"
        lazy
        centered
        ok-variant="danger"
        :ok-title="$t('ok')"
        :cancel-title="$t('cancel')"
        @ok="deleteRowAndSignal"
        @hidden="toBeDeletedRef = null"
      >
        {{ $t('delete_confirmation') }}
      </b-modal>

      <portal
        v-if="showSaveStatus"
        :to="inlineFormHeaderTarget(scope)"
        :disabled="!isRoot"
      >
        <div class="inline-form-toolbar">
          <span
            :class="['inline-form-status', 'inline-form-status--' + saveStatus]"
            role="status"
          >
            <span class="inline-form-status-dot" aria-hidden="true" />
            {{ $t(saveStatus) }}
          </span>
          <span v-if="usesStudentGestures" class="inline-form-hint">
            {{ $t($isMobile ? 'inline_edit_touch_hint' : 'inline_edit_hint') }}
          </span>
        </div>
      </portal>

      <div v-if="showPagination" class="pagination-wrapper">
        <div class="pagination">
          <b-spinner
            v-if="uv.extra.lazyLoad.pagination.loading"
            class="mr-1"
            small
            label="Next page is loading"
          />
          <ButtonItem :button="firstPageButton" />
          <ButtonItem :button="prevPageButton" />
          <div class="current-page-wrapper">
            <div class="current-page">
              {{ currentVisualPage
              }}<span v-if="pagesCount !== null" class="pages-count">{{
                '/' + pagesCount
              }}</span>
            </div>
          </div>
          <ButtonItem :button="nextPageButton" />
        </div>
      </div>

      <!-- The first form control is special, it points either to the empty row or to the first added row
           dynamically_. This is as to not lose focus when user starts editing empty row. -->
      <FormEntry
        v-if="firstRow !== null"
        ref="firstFormEntry"
        :uv="uv"
        :blocks="gridBlocks"
        :row="firstRow.row"
        entry-key="first"
        :row-ref="firstRow.ref"
        :locked="addedLocked"
        :scope="scope"
        :level="level"
        :is-top-level="isTopLevel"
        :show-delete="useDeleteAction.type === 'show'"
        @update="
          updateValue({ ...firstRow.ref, column: arguments[0] }, arguments[1])
        "
        @delete="confirmDelete(firstRow.ref)"
        @goto="$emit('goto', $event)"
      />
      <FormEntry
        v-for="rowId in newRowsPositions"
        :key="`added-${rowId}`"
        :uv="uv"
        :blocks="gridBlocks"
        :row="uv.newRows[rowId]"
        :entry-key="`added-${rowId}`"
        :row-ref="{ type: 'added', id: rowId }"
        :locked="addedLocked"
        :scope="scope"
        :level="level"
        :is-top-level="isTopLevel"
        :show-delete="useDeleteAction.type === 'show'"
        @update="
          updateValue(
            { type: 'added', id: rowId, column: arguments[0] },
            arguments[1],
          )
        "
        @delete="confirmDelete({ type: 'added', id: rowId })"
        @goto="$emit('goto', $event)"
      />
      <FormEntry
        v-for="rowI in shownRowPositions"
        :key="rowI"
        :class="shownRowPositions.length > 1 ? 'border-bottom p-3' : ''"
        :uv="uv"
        :blocks="gridBlocks"
        :row="uv.rows[rowI]"
        :entry-key="`existing-${rowI}`"
        :row-ref="{ type: 'existing', position: rowI }"
        :scope="scope"
        :level="level"
        :is-top-level="isTopLevel"
        :selection-mode="selectionMode"
        :show-delete="useDeleteAction.type === 'show'"
        @update="
          updateValue(
            { type: 'existing', position: rowI, column: arguments[0] },
            arguments[1],
          )
        "
        @delete="confirmDelete({ type: 'existing', position: rowI })"
        @goto="$emit('goto', $event)"
        @select="$emit('select', $event)"
      />

      <infinite-loading
        v-if="useInfiniteScrolling"
        force-use-infinite-wrapper
        spinner="spiral"
        @infinite="infiniteHandler"
      >
        <template #no-results>
          <span />
        </template>
        <template #no-more>
          <span />
        </template>
        <template #error>
          <span />
        </template>
      </infinite-loading>
    </template>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Watch } from 'vue-property-decorator'
import { mixins } from 'vue-class-component'
import { IResultColumnInfo, ValueType } from '@ozma-io/ozmadb-js/client'
import { namespace } from 'vuex-class'
import InfiniteLoading, { StateChanger } from 'vue-infinite-loading'

import { deepEquals, tryDicts, mapMaybe } from '@/utils'
import {
  interfaceButtonVariant,
  bootstrapVariantAttribute,
} from '@/utils_colors'
import type { IThemeRef } from '@/utils_colors'
import { isEditorialTheme } from '@/utils/glass2'
import type { CurrentChanges } from '@/state/staging_changes'
import { UserView } from '@/components'
import Errorbox from '@/components/Errorbox.vue'
import BaseUserView, {
  baseUserViewHandler,
  IBaseRowExtra,
  IBaseValueExtra,
  IBaseViewExtra,
} from '@/components/BaseUserView'
import FormEntry from '@/components/views/form/FormEntry.vue'
import type { IInlineForm } from '@/components/views/form/inline_form'
import {
  inlineFormHeaderTarget,
  inlineFormKey,
  studentCardKind,
} from '@/components/views/form/inline_form'
import { currentFormMode, formModeAttributes } from '@/components/views/form/form_modes'
import { attrToLink, Link } from '@/links'
import { ICurrentQueryHistory } from '@/state/query'
import {
  ICombinedUserView,
  IExtendedRowCommon,
  IExtendedRowInfo,
  IUserViewHandler,
  RowRef,
} from '@/user_views/combined'
import {
  GridElement,
  IGridInput,
  IGridSubBlock,
} from '@/components/form/FormGrid.vue'
import type { Button } from '@/components/buttons/buttons'
import ButtonItem from '@/components/buttons/ButtonItem.vue'
import { ITableLazyLoad, TableLazyLoad } from './Table.vue'
import { UserString, rawToUserString } from '@/state/translations'

export interface IButtonAction {
  name: UserString
  variant: string
  link: Link
}

export interface IElementField {
  type: 'field'
  index: number
  columnInfo: IResultColumnInfo
  caption: UserString
  forceCaption: boolean
  autofocus: boolean
}

export interface IElementButtons {
  type: 'buttons'
  actions: IButtonAction[]
}

export type FormElement = IElementField | IElementButtons

export type FormGridElement = GridElement<FormElement>

const adminIdentityOrder = new Map(
  [
    'id',
    'is_client',
    'last_name',
    'first_name',
    'patronymic',
    'nickname',
    'sex',
    'date_of_birth',
    'stage',
    'stage_softs',
    'loyalty',
    'blacklist_reason',
    'blacklist_date',
  ].map((name, index) => [name, index]),
)
const adminIdentitySections = new Map([
  [0, 0],
  [1, 1],
  [3, 2],
  [2, 3],
])
const adminBlacklistFields = new Set(['blacklist_reason', 'blacklist_date'])
const adminLoyaltyPrimaryFields = new Set([
  'card_number',
  'is_active',
  'has_apple_card',
  'activation_date',
])
const marketingHistoryFields = ['hots', 'history_stage_softs']
const adminFieldLabels = new Map([
  ['passport_no', 'student_passport_no'],
  ['bonus', 'student_bonus'],
  ['last_tg_touch_date', 'student_last_tg_touch'],
])

const gridFieldName = (item: FormGridElement): string | undefined =>
  item.type === 'element' && item.element.type === 'field'
    ? item.element.columnInfo.name
    : undefined

export interface IFormValueExtra extends IBaseValueExtra {
  valueFormatted?: string // Used at least for read-only number inputs.
}

export type IFormRowExtra = IBaseRowExtra

export const FormLazyLoad = TableLazyLoad
type IFormLazyLoad = ITableLazyLoad

const showStep = 3

export interface IFormViewExtra extends IBaseViewExtra {
  lazyLoad: IFormLazyLoad
}

export type IFormCombinedUserView = ICombinedUserView<
  IFormValueExtra,
  IFormRowExtra,
  IFormViewExtra
>
export type IFormExtendedRowInfo = IExtendedRowInfo<IFormRowExtra>
export type IFormExtendedRowCommon = IExtendedRowCommon<
  IFormValueExtra,
  IFormRowExtra
>
export const numberTypes: ValueType['type'][] = ['int', 'decimal']

export const formUserViewHandler: IUserViewHandler<
  IFormValueExtra,
  IFormRowExtra,
  IFormViewExtra
> = {
  ...baseUserViewHandler,

  createLocalUserView(uv: IFormCombinedUserView, oldView?: IFormViewExtra) {
    const baseExtra = baseUserViewHandler.createLocalUserView(uv, oldView)

    const lazyLoad =
      oldView?.lazyLoad ?? FormLazyLoad.parse(uv.attributes['lazy_load'])

    return {
      ...baseExtra,
      lazyLoad,
    }
  },
}

const query = namespace('query')
const settings = namespace('settings')

@UserView({
  handler: formUserViewHandler,
  useLazyLoad: true,
})
@Component({
  provide(this: UserViewForm) {
    return { [inlineFormKey]: this.inlineForm }
  },
  components: {
    FormEntry,
    Errorbox,
    ButtonItem,
    InfiniteLoading,
  },
})
export default class UserViewForm extends mixins<
  BaseUserView<IFormValueExtra, IFormRowExtra, IFormViewExtra>
>(BaseUserView) {
  @query.State('current') query!: ICurrentQueryHistory | null
  @settings.Getter('businessModeEnabled') businessModeEnabled!: boolean
  @settings.State('currentThemeRef') currentThemeRef!: IThemeRef | null
  @Prop({ type: Boolean, default: false }) switchingFormMode!: boolean
  private activeField: { key: string; finalize: () => boolean } | null = null
  readonly inlineFormHeaderTarget = inlineFormHeaderTarget

  finishFieldEditing(): boolean {
    return this.activeField?.finalize() ?? true
  }

  get inlineForm(): IInlineForm {
    return {
      enabled: () => this.inlinePresentation,
      editing: () => this.forceInlineEditing,
      doubleTap: () => this.usesStudentGestures,
      isActive: (field) => this.activeField?.key === field,
      open: (field, finalize) => {
        if (this.switchingFormMode || this.activeField?.key === field) return
        if (!this.finishFieldEditing()) return
        this.activeField = { key: field, finalize }
      },
      close: (field) => {
        if (this.activeField?.key === field) this.activeField = null
      },
    }
  }

  private get inlinePresentation(): boolean {
    return (
      isEditorialTheme(this.currentThemeRef) &&
      !this.selectionMode &&
      !this.containsOnlyOneIframe
    )
  }

  private get forceInlineEditing(): boolean {
    return (
      this.uv.args.args === null ||
      this.uv.attributes['edit_mode'] === 'always'
    )
  }

  private get usesStudentGestures(): boolean {
    return !this.forceInlineEditing && studentCardKind(this.uv.args) !== null
  }

  private get showSaveStatus(): boolean {
    if (!this.inlinePresentation || !this.isRoot) return false
    const isEditable = (row: IFormExtendedRowCommon | undefined) =>
      row?.values.some((value) => Boolean(value.info?.field))
    return Boolean(
      isEditable(this.firstRow?.row) ||
        this.newRowsPositions.some((id) => isEditable(this.uv.newRows[id])) ||
        this.shownRowPositions.some((position) =>
          isEditable(this.uv.rows?.[position]),
        ),
    )
  }

  private get saveStatus(): string {
    const changes: CurrentChanges = this.$store.state.staging.current
    if (changes.isScopeEmpty(this.scope)) return 'all_changes_saved'
    if (this.currentSubmit !== null) return 'saving_changes'
    if (this.$store.state.errors.errors.staging?.length) return 'save_failed'
    return 'unsaved_changes'
  }

  @Watch('inlinePresentation')
  private resetInlineEditing() {
    this.activeField = null
  }

  private deletedOne = false
  private toBeDeletedRef: RowRef | null = null

  private autoscrollTimer: number | null = null
  private autoscrollForward = true

  private get showPagination() {
    return (
      this.uv.extra.lazyLoad.type === 'pagination' &&
      this.uv.rowLoadState.fetchedRowCount >=
        this.uv.extra.lazyLoad.pagination.perPage
    )
  }

  private get useInfiniteScrolling() {
    return (
      this.uv.extra.lazyLoad.type === 'infinite_scroll' &&
      (!this.uv.rowLoadState.complete ||
        this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength <
          this.uv.rowLoadState.fetchedRowCount)
    )
  }

  private get nextPageButton(): Button | null {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return null

    return {
      type: 'callback',
      icon: 'navigate_next',
      variant: interfaceButtonVariant,
      disabled:
        (this.uv.rowLoadState.complete && this.onLastPage) ||
        (this.uv.extra.lazyLoad.type === 'pagination' &&
          this.uv.extra.lazyLoad.pagination.loading),
      callback: () => this.goToNextPage(),
    }
  }

  private get prevPageButton(): Button | null {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return null

    return {
      type: 'callback',
      icon: 'navigate_before',
      variant: interfaceButtonVariant,
      disabled: this.uv.extra.lazyLoad.pagination.currentPage === 0,
      callback: () => this.goToPrevPage(),
    }
  }

  private get firstPageButton(): Button | null {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return null
    return {
      type: 'callback',
      icon: 'first_page',
      variant: interfaceButtonVariant,
      disabled: this.uv.extra.lazyLoad.pagination.currentPage === 0,
      callback: () => this.goToPage(0),
    }
  }

  private goToPrevPage() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return

    if (this.uv.extra.lazyLoad.pagination.currentPage > 0) {
      this.uv.extra.lazyLoad.pagination.currentPage--
    }
  }

  private goToNextPage() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return

    if (this.nextPageRequiresLoading) {
      this.uv.extra.lazyLoad.pagination.loading = true
      this.$emit('load-next-chunk', () => {
        if (this.uv.extra.lazyLoad.type !== 'pagination') return

        this.uv.extra.lazyLoad.pagination.loading = false
        this.uv.extra.lazyLoad.pagination.currentPage++
      })
    } else {
      this.uv.extra.lazyLoad.pagination.currentPage++
    }
  }

  private goToPage(page: number) {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    const { pagination } = this.uv.extra.lazyLoad
    const { rowLoadState } = this.uv

    const requiredRowNumber = (page + 1) * pagination.perPage

    if (requiredRowNumber <= rowLoadState.fetchedRowCount) {
      pagination.currentPage = page
    } else if (this.uv.rowLoadState.complete) {
      pagination.currentPage =
        Math.floor(rowLoadState.fetchedRowCount / pagination.perPage) - 1
    } else {
      pagination.loading = true
      this.$emit('load-entries', requiredRowNumber, () => {
        this.$nextTick(() => {
          if (requiredRowNumber <= this.uv.rowLoadState.fetchedRowCount) {
            pagination.currentPage = page
          } else {
            // Not sure why do we need `- 1` here but doesn't need it in tables.
            pagination.currentPage =
              Math.floor(
                this.uv.rowLoadState.fetchedRowCount / pagination.perPage,
              ) - 1
          }
          pagination.loading = false
        })
      })
    }
  }

  private navigateToPage(page: number) {
    const params = new URLSearchParams(window.location.search)
    params.set('__p', String(page + 1))
    const url = `${window.location.pathname}?${params.toString()}`
    window.location.replace(url)
  }

  private handleAutoscroll() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    const pagination = this.uv.extra.lazyLoad.pagination
    const isComplete = this.uv.rowLoadState.complete
    const fetchedRowCount = this.uv.rowLoadState.fetchedRowCount
    const knownPages = this.pagesCount
    const effectivePages =
      knownPages !== null
        ? knownPages
        : isComplete
          ? Math.max(
              Math.ceil(fetchedRowCount / pagination.perPage),
              0,
            )
          : null
    const hasKnownPages = effectivePages !== null
    const lastPageIndex =
      hasKnownPages && effectivePages! > 0 ? effectivePages! - 1 : 0
    const canStepForward =
      !isComplete ||
      !hasKnownPages ||
      pagination.currentPage < lastPageIndex
    const hasMultiplePages =
      hasKnownPages && effectivePages! > 1
    const hasLastPage = hasKnownPages && effectivePages! > 0

    switch (pagination.autoscrollDirection) {
      case 'backward':
        if (pagination.currentPage > 0) {
          this.goToPrevPage()
        } else if (hasLastPage) {
          if (pagination.autoscrollRefresh) this.navigateToPage(lastPageIndex)
          else this.goToPage(lastPageIndex)
        } else if (pagination.autoscrollRefresh) {
          this.navigateToPage(0)
        }
        break

      case 'alternate':
        if (this.autoscrollForward) {
          if (!canStepForward) {
            this.autoscrollForward = false
            if (pagination.autoscrollRefresh) this.navigateToPage(0)
            else if (hasMultiplePages) this.goToPrevPage()
          } else {
            this.goToNextPage()
          }
        } else if (pagination.currentPage <= 0) {
          this.autoscrollForward = true
          if (pagination.autoscrollRefresh) {
            if (hasLastPage) this.navigateToPage(lastPageIndex)
            else this.navigateToPage(0)
          } else if (hasMultiplePages) {
            this.goToNextPage()
          }
        } else {
          this.goToPrevPage()
        }
        break

      default:
        if (!canStepForward) {
          if (pagination.autoscrollRefresh) this.navigateToPage(0)
          else this.goToPage(0)
        } else {
          this.goToNextPage()
        }
    }
  }


  private setupAutoscroll() {
    if (this.autoscrollTimer !== null) {
      clearInterval(this.autoscrollTimer)
      this.autoscrollTimer = null
    }
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    const seconds = this.uv.extra.lazyLoad.pagination.autoscrollSeconds
    if (!seconds || seconds <= 0) return
    this.autoscrollForward =
      this.uv.extra.lazyLoad.pagination.autoscrollDirection !== 'backward'
    this.autoscrollTimer = window.setInterval(
      () => this.handleAutoscroll(),
      seconds * 1000,
    )
  }

  private get currentVisualPage() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return '0'

    return String((this.uv.extra.lazyLoad.pagination?.currentPage ?? 0) + 1)
  }

  @Watch('currentVisualPage')
  private updateCurrentPageToParent() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return
    if (!this.isTopLevel) return

    this.$emit(
      'update:current-page',
      this.uv.extra.lazyLoad.pagination.currentPage,
    )
  }

  private get onLastPage() {
    if (!this.uv.rows || this.uv.extra.lazyLoad.type !== 'pagination')
      return false

    const shownRowCount =
      this.uv.extra.lazyLoad.pagination.perPage *
      (this.uv.extra.lazyLoad.pagination.currentPage + 1)
    return this.uv.rowLoadState.fetchedRowCount <= shownRowCount
  }

  private pageRequiresLoading(page: number) {
    if (
      !this.uv.rows ||
      this.uv.rowLoadState.complete ||
      this.uv.extra.lazyLoad.type !== 'pagination'
    )
      return false

    const shownRowCount = this.uv.extra.lazyLoad.pagination.perPage * (page + 2)
    return this.uv.rowLoadState.fetchedRowCount < shownRowCount
  }

  private get nextPageRequiresLoading() {
    if (this.uv.extra.lazyLoad.type !== 'pagination') return false
    return this.pageRequiresLoading(
      this.uv.extra.lazyLoad.pagination.currentPage + 1,
    )
  }

  private get pagesCount(): number | null {
    if (
      this.uv.extra.lazyLoad.type !== 'pagination' ||
      !this.uv.rowLoadState.complete
    )
      return null

    return Math.ceil(
      this.uv.rowLoadState.fetchedRowCount /
        this.uv.extra.lazyLoad.pagination.perPage,
    )
  }

  private infiniteHandler(ev: StateChanger) {
    if (this.uv.extra.lazyLoad.type !== 'infinite_scroll') return

    this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength += showStep

    if (
      !this.uv.rowLoadState.complete &&
      this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength >
        this.uv.rowLoadState.fetchedRowCount
    ) {
      this.$emit('load-next-chunk', (result: boolean) => {
        if (this.uv.rowLoadState.complete) {
          if (this.uv.rowLoadState.fetchedRowCount !== 0) {
            ev.loaded()
          }
          ev.complete()
        } else {
          ev.loaded()
        }

        if (this.uv.extra.lazyLoad.type !== 'infinite_scroll') return
        this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength =
          this.uv.rowLoadState.fetchedRowCount
      })
    } else if (
      this.uv.rowLoadState.complete &&
      this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength >=
        this.uv.rowLoadState.fetchedRowCount
    ) {
      if (this.uv.rowLoadState.fetchedRowCount !== 0) {
        ev.loaded()
      }
      ev.complete()

      this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength =
        this.uv.rowLoadState.fetchedRowCount
    } else {
      ev.loaded()
    }
  }

  get firstRow(): { row: IFormExtendedRowCommon; ref: RowRef } | null {
    if (
      this.uv.newRowsOrder.length === 0 &&
      !this.uv.rows &&
      this.uv.emptyRow
    ) {
      return {
        row: this.uv.emptyRow,
        ref: { type: 'new' },
      }
    } else if (this.uv.newRowsOrder.length > 0) {
      return {
        row: this.uv.newRows[this.uv.newRowsOrder[0]],
        ref: { type: 'added', id: this.uv.newRowsOrder[0] },
      }
    } else {
      return null
    }
  }

  // Because we treat the first added row specially we use only second+ new rows here.
  get newRowsPositions() {
    return this.uv.newRowsOrder.slice(1)
  }

  // When we only have one record displayed, we hide "Delete" button and add is an an action to menu instead.
  get useDeleteAction():
    | { type: 'show_with_ref'; ref: RowRef }
    | { type: 'show' }
    | { type: 'hide' } {
    if (
      this.businessModeEnabled &&
      this.uv.attributes['business_mode_disable_delete']
    ) {
      return { type: 'hide' }
    } else if (
      this.rowPositions.length === 0 &&
      this.newRowsPositions.length === 1
    ) {
      return {
        type: 'show_with_ref',
        ref: { type: 'added', id: this.newRowsPositions[0] },
      }
    } else if (
      this.rowPositions.length === 1 &&
      this.newRowsPositions.length === 0
    ) {
      return {
        type: 'show_with_ref',
        ref: { type: 'existing', position: this.rowPositions[0] },
      }
    } else {
      return { type: 'show' }
    }
  }

  get blockSizes(): number[] | null {
    const rawBlockSizes = this.formAttributes['block_sizes']
    if (!(rawBlockSizes instanceof Array)) {
      return null
    }
    const blockSizes = rawBlockSizes.map((x) => {
      const n = Math.round(Number(x))
      return Number.isInteger(n) ? Math.max(0, Math.min(n, 12)) : undefined
    })
    return blockSizes.every((x) => x !== undefined)
      ? (blockSizes as number[])
      : null
  }

  private get formMode(): string | null {
    return currentFormMode(this.uv)
  }

  private get editorialStudentV2(): boolean {
    return this.inlinePresentation && studentCardKind(this.uv.args) === 'admin'
  }

  private get editorialStudentMarketing(): boolean {
    return (
      this.inlinePresentation && studentCardKind(this.uv.args) === 'marketing'
    )
  }

  private get formAttributes() {
    return (
      formModeAttributes(this.uv.attributes, this.formMode) ??
      this.uv.attributes
    )
  }

  // Whether some nested user view is stretched across the whole form width.
  // Such views get a sticky header, which only works when no ancestor between
  // them and the page scroll container is a scroll container itself.
  get hasFullWidthNestedUserView(): boolean {
    const blockSizes = this.blockSizes
    // Without `block_sizes` the form is two-column, so nothing is full-width.
    if (blockSizes === null) return false

    const viewAttrs = this.formAttributes
    return this.uv.info.columns.some((_column, i) => {
      const columnAttrs = formModeAttributes(
        this.uv.columnAttributes[i],
        this.formMode,
      )
      const getColumnAttr = (name: string) =>
        tryDicts(name, columnAttrs, viewAttrs)
      if (getColumnAttr('control') !== 'user_view') return false
      if (!(getColumnAttr('visible') ?? true)) return false
      if (!this.columnInFormMode(getColumnAttr('form_mode_scope'))) return false

      const blockAttr = Number(getColumnAttr('form_block'))
      const blockNumber = Number.isNaN(blockAttr) ? 0 : blockAttr
      const block = Math.max(0, Math.min(blockNumber, blockSizes.length - 1))
      return blockSizes[block] === 12
    })
  }

  get gridBlocks(): FormGridElement[] {
    const viewAttrs = this.formAttributes
    const studentCard = this.inlinePresentation
      ? studentCardKind(this.uv.args)
      : null

    // Intermediate structure to collect elements per block, with sub-block info
    interface BlockCollector {
      size: number
      elements: {
        element: IGridInput<FormElement>
        subBlock?: number
        order?: number
        isUserView: boolean
      }[]
      hasSubBlocks: boolean
    }

    const blockSizes = this.blockSizes ?? [12]
    const editorialAdmin = this.editorialStudentV2 && blockSizes.length > 3
    const placeAdminCommunication = editorialAdmin && this.formMode === 'admin'
    const marketingHistoryBlocks =
      this.editorialStudentMarketing && blockSizes.length >= 7
        ? new Map(
            marketingHistoryFields.map((field, index) => [
              field,
              blockSizes.length + index,
            ]),
          )
        : new Map<string, number>()
    const layoutSizes = [
      ...blockSizes,
      ...Array<number>(marketingHistoryBlocks.size).fill(12),
    ]
    const collectors: BlockCollector[] = layoutSizes.map((size, index) => ({
      size: editorialAdmin && index === 3 ? 8 : size,
      elements: [],
      hasSubBlocks: false,
    }))

    // If 'block_sizes' attribute is not used or invalid,
    // then two-column layout is used.
    const inputWidth = this.blockSizes === null ? 6 : 12

    // Add columns to blocks
    this.uv.info.columns.forEach((columnInfo, i) => {
      const columnAttrs = formModeAttributes(
        this.uv.columnAttributes[i],
        this.formMode,
      )
      const getColumnAttr = (name: string) =>
        tryDicts(name, columnAttrs, viewAttrs)
      const isUserView =
        Boolean(getColumnAttr('control') === 'user_view') ?? false

      const visible = Boolean(getColumnAttr('visible') ?? true)
      if (
        !visible ||
        !this.columnInFormMode(getColumnAttr('form_mode_scope'))
      ) {
        return
      }

      const blockAttr = Number(getColumnAttr('form_block'))
      const blockNumber = Number.isNaN(blockAttr) ? 0 : blockAttr
      const identityOrder = editorialAdmin
        ? adminIdentityOrder.get(columnInfo.name)
        : undefined
      const communication =
        placeAdminCommunication && columnInfo.name === 'communication_ways'
      const editorialSection = communication
        ? 3
        : identityOrder !== undefined
          ? 0
          : undefined
      const historyBlock = marketingHistoryBlocks.get(columnInfo.name)
      const block =
        historyBlock ??
        (editorialSection !== undefined
          ? 1
          : Math.max(0, Math.min(blockNumber, blockSizes.length - 1)))

      const subBlockAttr = getColumnAttr('form_sub_block')
      const subBlockNumber =
        subBlockAttr !== undefined && subBlockAttr !== null
          ? Number(subBlockAttr)
          : undefined
      const subBlock =
        editorialSection ??
        (historyBlock !== undefined
          ? 0
          : subBlockNumber !== undefined && !Number.isNaN(subBlockNumber)
            ? subBlockNumber
            : undefined)
      if (subBlock !== undefined) {
        collectors[block].hasSubBlocks = true
      }

      const adminLabel = editorialAdmin
        ? adminFieldLabels.get(columnInfo.name)
        : undefined
      const captionAttr = adminLabel
        ? this.$t(adminLabel).toString()
        : rawToUserString(getColumnAttr('caption'))
      const caption =
        editorialAdmin && columnInfo.name === 'id'
          ? 'ID'
          : captionAttr ?? columnInfo.name

      const autofocus = columnInfo?.name === this.autofocusElementName

      const element: IGridInput<IElementField> = {
        type: 'element',
        size: inputWidth,
        isUserView,
        element: {
          type: 'field',
          index: i,
          columnInfo,
          caption,
          forceCaption: Boolean(captionAttr),
          autofocus,
        },
      }
      const rawOrder = getColumnAttr('form_order')
      const order =
        identityOrder ??
        (typeof rawOrder === 'number' && Number.isFinite(rawOrder)
          ? rawOrder
          : undefined)
      collectors[block].elements.push({ element, subBlock, order, isUserView })
    })

    for (const [block, { elements }] of collectors.entries()) {
      if (editorialAdmin && block === 1) {
        elements.sort(
          (a, b) =>
            (adminIdentitySections.get(a.subBlock ?? -1) ?? 4) -
              (adminIdentitySections.get(b.subBlock ?? -1) ?? 4) ||
            (a.order ?? Number.MAX_SAFE_INTEGER) -
              (b.order ?? Number.MAX_SAFE_INTEGER),
        )
      } else if (elements.some(({ order }) => order !== undefined)) {
        elements.sort(
          (a, b) =>
            (a.order ?? Number.MAX_SAFE_INTEGER) -
            (b.order ?? Number.MAX_SAFE_INTEGER),
        )
      }
    }

    // Handle deprecated form_buttons
    const formButtons = viewAttrs['form_buttons']
    if (formButtons !== undefined && Array.isArray(formButtons)) {
      console.warn(
        '@form_buttons attribute deprecated,  will be deleted future.',
      )

      formButtons.forEach((buttons, i) => {
        const blockAttr = Number(buttons['form_block'])
        const blockNumber = Number.isNaN(blockAttr) ? 0 : blockAttr
        const block = Math.max(0, Math.min(blockNumber, blockSizes.length - 1))

        const actions: IButtonAction[] = []
        if (Array.isArray(buttons['actions'])) {
          buttons['actions'].forEach((action) => {
            const name = rawToUserString(action.name)
            if (name === null) {
              return
            }
            if (typeof action.variant !== 'string') {
              return
            }
            const link = attrToLink(action)
            if (link === null) {
              return
            }
            actions.push({ name: action.name, variant: action.variant, link })
          })
        }

        if (actions.length > 0) {
          const element: IGridInput<IElementButtons> = {
            type: 'element',
            size: 12,
            element: {
              type: 'buttons',
              actions,
            },
          }
          collectors[block].elements.push({ element, isUserView: false })
        }
      })
    }

    // Parse sub_block_titles: { "0": { "0": "Title", "1": "Title2" }, ... }
    const subBlockTitlesAttr = viewAttrs['sub_block_titles']
    const getSubBlockTitle = (
      blockIdx: number,
      subBlockIdx: number,
    ): string | undefined => {
      if (placeAdminCommunication && blockIdx === 1 && subBlockIdx === 3)
        return undefined
      if (editorialAdmin && blockIdx === 10 && subBlockIdx === 0)
        return this.$t('student_archive').toString()
      if (subBlockTitlesAttr && typeof subBlockTitlesAttr === 'object') {
        const blockTitles = (subBlockTitlesAttr as Record<string, any>)[
          String(blockIdx)
        ]
        if (blockTitles && typeof blockTitles === 'object') {
          const title = (blockTitles as Record<string, any>)[
            String(subBlockIdx)
          ]
          return typeof title === 'string' ? title : undefined
        }
      }
      return undefined
    }

    const isSharedSubBlock = (block: number, section: number): boolean =>
      (studentCard === 'admin' &&
        ((block === 1 && section === 1) || (block === 3 && section === 0))) ||
      (studentCard === 'marketing' &&
        ((block === 0 && section === 1) || (block === 2 && section === 0)))

    const isArchive = (block: number, section: number): boolean =>
      section === 0 &&
      ((studentCard === 'admin' && block === 10) ||
        (studentCard === 'marketing' && block === 6))

    // Parse sub_block_colors: { "0": { "0": "#e74c3c", "1": "#3498db" }, ... }
    const subBlockColorsAttr = viewAttrs['sub_block_colors']
    const getSubBlockColor = (
      blockIdx: number,
      subBlockIdx: number,
    ): string | undefined => {
      if (this.formSubBlockMonochromeEnabled) return undefined
      const [colorBlock, colorSection] =
        editorialAdmin && blockIdx === 1 && subBlockIdx === 3
          ? [2, 1]
          : [blockIdx, subBlockIdx]
      if (subBlockColorsAttr && typeof subBlockColorsAttr === 'object') {
        const blockColors = (subBlockColorsAttr as Record<string, any>)[
          String(colorBlock)
        ]
        if (blockColors && typeof blockColors === 'object') {
          const color = (blockColors as Record<string, any>)[
            String(colorSection)
          ]
          return typeof color === 'string' ? color : undefined
        }
      }
      return undefined
    }

    const historyAnchors = new Map<number, string>()
    const historyShortcuts: NonNullable<
      IGridSubBlock<FormElement>['shortcuts']
    > = []
    for (const [field, block] of marketingHistoryBlocks) {
      const entry = collectors[block].elements[0]?.element.element
      if (entry?.type !== 'field') continue
      const target = this.$id(`student-history-${field}`)
      historyAnchors.set(block, target)
      historyShortcuts.push({ title: this.$ustOrEmpty(entry.caption), target })
    }

    const buildSubBlock = (
      block: number,
      section: number,
      fields: IGridInput<FormElement>[],
    ): IGridSubBlock<FormElement> => {
      const hasCard = section >= 0
      const configuredTitle = hasCard
        ? getSubBlockTitle(block, section)
        : undefined
      const collapsible = Boolean(configuredTitle) && isArchive(block, section)
      const [first] = fields
      const usesNestedTitle =
        this.inlinePresentation &&
        !collapsible &&
        fields.length === 1 &&
        first.isUserView &&
        first.element.type === 'field' &&
        configuredTitle === this.$ustOrEmpty(first.element.caption)
      const title = usesNestedTitle ? undefined : configuredTitle
      let content: FormGridElement[] = fields
      let splitColumns = false

      if (
        (editorialAdmin || studentCard === 'marketing') &&
        block === 1 &&
        section === 0
      ) {
        const isBlacklistField = (field: FormGridElement) =>
          adminBlacklistFields.has(gridFieldName(field) ?? '')
        const blacklist = fields.filter(isBlacklistField)
        if (blacklist.length > 0) {
          content = [
            ...fields.filter((field) => !isBlacklistField(field)),
            { type: 'section', size: 12, inset: true, content: blacklist },
          ]
        }
      } else if (
        editorialAdmin &&
        block === 3 &&
        (section === 0 || section === 2)
      ) {
        const isLeftField = (field: FormGridElement) => {
          const name = gridFieldName(field)
          return section === 0
            ? adminLoyaltyPrimaryFields.has(name ?? '')
            : name === 'notes'
        }
        const left = fields.filter(isLeftField)
        const right = fields.filter((field) => !isLeftField(field))
        if (left.length > 0 && right.length > 0) {
          content = [
            { type: 'section', size: 6, content: left },
            { type: 'section', size: 6, content: right },
          ]
          splitColumns = true
        }
      }

      return {
        hasCard,
        title,
        shared: isSharedSubBlock(block, section),
        collapsible,
        color: hasCard ? getSubBlockColor(block, section) : undefined,
        splitColumns,
        shortcuts:
          studentCard === 'marketing' && block === 1 && section === 0
            ? historyShortcuts
            : undefined,
        content,
      }
    }

    // Build final grid blocks
    const result: FormGridElement[] = collectors.map((collector, blockIdx) => {
      if (!collector.hasSubBlocks || !this.formSubBlocksEnabled) {
        // Legacy path: this block has no sub-blocks (or setting is off), return a plain section
        const content = collector.elements.map((e) => e.element)
        const singleUserViewSection =
          content.length === 1 && collector.elements[0]?.isUserView
        return {
          type: 'section' as const,
          size: collector.size,
          content,
          singleUserViewSection,
          hasNoContent: content.length === 0,
        }
      }

      // Sub-block path: process elements in sequential order to preserve visual positions.
      // Consecutive elements sharing the same form_sub_block key are grouped into one subBlock.
      // Elements without form_sub_block (key = -1) form their own inline subBlock at their position.
      const subBlocks: IGridSubBlock<FormElement>[] = []
      let currentKey = -2 // sentinel: no active group
      let currentElements: IGridInput<FormElement>[] = []
      for (const entry of collector.elements) {
        const key = entry.subBlock ?? -1
        if (key !== currentKey) {
          if (currentElements.length > 0) {
            subBlocks.push(buildSubBlock(blockIdx, currentKey, currentElements))
          }
          currentKey = key
          currentElements = []
        }
        currentElements.push(entry.element)
      }
      if (currentElements.length > 0) {
        subBlocks.push(buildSubBlock(blockIdx, currentKey, currentElements))
      }

      const totalElements = collector.elements.length
      return {
        type: 'section_with_sub_blocks' as const,
        size: collector.size,
        subBlocks,
        hasNoContent: totalElements === 0,
        stack: editorialAdmin && (blockIdx === 1 || blockIdx === 3),
        anchor: historyAnchors.get(blockIdx),
      }
    })

    if (editorialAdmin) {
      return [
        result[1],
        result[3],
        ...result.filter((_, index) => index !== 1 && index !== 3),
      ]
    }
    if (marketingHistoryBlocks.size > 0) {
      return [
        ...result.slice(0, 5),
        ...result.slice(blockSizes.length),
        ...result.slice(5, blockSizes.length),
      ]
    }
    return result
  }

  private columnInFormMode(scope: unknown): boolean {
    return (
      this.formMode === null ||
      typeof scope !== 'string' ||
      scope === this.formMode
    )
  }

  private async init() {
    if (this.isTopLevel) {
      this.$emit(
        'update:body-style',
        `
        @media print {
            @page {
                size: portrait;
            }
        }
      `,
      )
    }

    // Almost dirty hack for saving forms for new entries which has no (required && empty) fields.
    if (this.firstRow) {
      const isNewEntry = this.uv.args.args === null
      if (isNewEntry) {
        const columnNotRequired = (column: IResultColumnInfo) =>
          !column.mainField ||
          column.mainField.field.isNullable ||
          column.mainField.field.defaultValue !== undefined
        const canBeSavedImmediately =
          this.uv.info.columns.every(columnNotRequired)
        if (canBeSavedImmediately) {
          const firstColumnIndex = this.uv.info.columns.findIndex(
            (c) => c.mainField,
          )
          if (firstColumnIndex !== -1) {
            await this.updateValue(
              { ...this.firstRow.ref, column: firstColumnIndex },
              this.firstRow.row.values[firstColumnIndex].value ?? '',
            )
          }
        }
      }
    }
  }

  private get autofocusElementName(): string | null {
    if (!this.firstRow) return null
    const isNewEntry = this.uv.args.args === null
    if (!isNewEntry) return null

    const columnRequiredAndEmpty = (column: IResultColumnInfo) =>
      column.mainField &&
      !column.mainField.field.isNullable &&
      column.mainField.field.defaultValue === undefined &&
      !(column.name in this.defaultValues)
    const columnNotRequiredAndEmpty = (column: IResultColumnInfo) =>
      column.mainField &&
      column.mainField.field.defaultValue === undefined &&
      !(column.name in this.defaultValues)
    const firstRequiredColumn = this.uv.info.columns.find(
      columnRequiredAndEmpty,
    )
    const columnToFocus =
      firstRequiredColumn ??
      this.uv.info.columns.find(columnNotRequiredAndEmpty)
    return columnToFocus?.name ?? null
  }

  get buttons() {
    const buttons: Button[] = []
    const deleteRef = this.useDeleteAction
    if (deleteRef.type === 'show_with_ref') {
      buttons.push({
        icon: 'delete_outline',
        caption: this.$t('delete').toString(),
        callback: () => this.confirmDelete(deleteRef.ref),
        variant: bootstrapVariantAttribute('danger'),
        type: 'callback',
      })
    }
    return buttons
  }

  private confirmDelete(ref: RowRef) {
    this.toBeDeletedRef = ref
    this.$bvModal.show(this.$id('confirmDelete'))
  }

  private deleteRowAndSignal() {
    this.deleteRow(this.toBeDeletedRef!)
    this.deletedOne = true
  }

  @Watch('buttons', { deep: true, immediate: true })
  private updateButtons() {
    this.$emit('update:buttons', this.buttons)
  }

  private created() {
    void this.init()
  }

  @Watch('uv')
  private uvChanged(uv: IFormCombinedUserView, oldUv: IFormCombinedUserView) {
    if (this.inlinePresentation && !deepEquals(uv.args, oldUv.args)) {
      this.resetInlineEditing()
    }
    void this.init()

    // Select row automatically if saved with a button.
    if (this.selectionMode && !this.autoSaved && this.uv.rows?.length === 1) {
      const row = this.uv.rows[0]
      if (row.oldAddedId !== undefined) {
        this.$emit('select', this.uv.rows[0].extra.selectionEntry)
      }
    }
  }

  private get initialPage() {
    return !this.isRoot ||
      this.query === null ||
      this.query.root.page === null ||
      this.query.root.page < 1
      ? null
      : this.query.root.page
  }

  @Watch('uv', { immediate: true })
  private uvInit(newUv: any, oldUv: any) {
    if (oldUv) return // Fire method once.

    if (
      this.initialPage !== null &&
      this.uv.extra.lazyLoad.type === 'pagination'
    ) {
      this.goToPage(this.initialPage)
    }
  }

  @Watch('rowPositions')
  private returnIfEmpty() {
    // Go back if we removed all entries.
    if (
      this.isRoot &&
      this.deletedOne &&
      this.rowPositions.length === 0 &&
      this.uv.newRowsOrder.length === 0
    ) {
      this.deletedOne = false // In case we end up in the same uv.
      this.$emit('goto-previous')
    }
  }

  protected mounted() {
    this.setupAutoscroll()
  }

  protected beforeDestroy() {
    if (this.autoscrollTimer !== null) {
      clearInterval(this.autoscrollTimer)
    }
  }

  get rowPositions() {
    if (this.uv.rows === null) {
      return []
    } else {
      return mapMaybe(
        (row, rowI) => (row.deleted ? undefined : rowI),
        this.uv.rows,
      )
    }
  }

  get shownRowPositions() {
    if (this.uv.extra.lazyLoad.type === 'pagination') {
      const start =
        this.uv.extra.lazyLoad.pagination.currentPage *
        this.uv.extra.lazyLoad.pagination.perPage
      const end = start + this.uv.extra.lazyLoad.pagination.perPage
      return this.rowPositions.slice(start, end)
    } else if (this.uv.extra.lazyLoad.type === 'infinite_scroll') {
      return this.rowPositions.slice(
        0,
        this.uv.extra.lazyLoad.infiniteScroll.shownRowsLength,
      )
    } else {
      throw new Error('Wrong lazyLoad type')
    }
  }

  get containsOnlyOneIframe() {
    return (
      this.uv.columnAttributes.length === 1 &&
      this.uv.columnAttributes[0].control === 'iframe'
    )
  }

  private get uiAnimationsEnabled(): boolean {
    return this.$store.state.settings.current.getEntry(
      'ui_animations_enabled',
      Boolean,
      true,
    )
  }

  private get formSubBlocksEnabled(): boolean {
    return (
      isEditorialTheme(this.currentThemeRef) ||
      this.$store.state.settings.current.getEntry('form_sub_blocks', Boolean, false)
    )
  }

  private get formSubBlockMonochromeEnabled(): boolean {
    return this.$store.state.settings.current.getEntry(
      'form_sub_block_monochrome',
      Boolean,
      false,
    )
  }
}
</script>

<style lang="scss" scoped>
.view-form {
  background-color: var(--userview-background-color);
  /* Don't use `height: 100%` here! It breaks table lazy-loading */
  padding: 1.875rem 2.25rem !important;
  overflow-x: hidden;
  overflow-y: auto;
  color: var(--form-foregroundColor);
  animation: form-screen-enter 0.34s cubic-bezier(0.16, 1, 0.3, 1);
  transform-origin: center top;

  @include mobile {
    padding: 1rem !important;
  }

  /* `overflow-y: auto` here never actually scrolls (the height follows the
     content), but it still makes a scroll container, and sticky headers of
     nested user views would resolve against it and never move. Glass themes
     already drop the overflow globally; do it for the rest when needed. */
  &.has-full-width-nested-userview:not(.contains-only-one-iframe) {
    overflow: visible;
  }

  &.contains-only-one-iframe {
    padding: 0 !important;
    flex: 1;
    min-height: 0;
    height: 100%;
    overflow: hidden;

    ::v-deep .first_level_grid_block,
    ::v-deep .first_level_grid_block > .row,
    ::v-deep .first_level_grid_block > .row > .col,
    ::v-deep .first_level_grid_block > .row > [class*="col-"],
    ::v-deep .element-block,
    ::v-deep .element-block > div,
    ::v-deep .element-block > div > span,
    ::v-deep .element-block > div > span > div,
    ::v-deep .row-override,
    ::v-deep .input_container,
    ::v-deep .input-slot,
    ::v-deep .iframe-container {
      height: 100%;
      margin-bottom: 0 !important;
    }

    ::v-deep .border-label {
      display: none;
    }

    ::v-deep .container-fluid,
    ::v-deep .form_container,
    ::v-deep .form-entry,
    ::v-deep .no-gutters,
    ::v-deep .no-gutters > .col,
    ::v-deep .form_container > .row,
    ::v-deep .form_container > .row > [class*="col-"] {
      height: 100%;
    }
  }
}

.view-form.animations-disabled {
  animation: none !important;
}

@keyframes form-screen-enter {
  from {
    transform: translateY(0.75rem);
    opacity: 0;
  }

  to {
    transform: translateY(0);
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .view-form {
    animation: none;
  }
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.7rem;

  .pagination {
    display: flex;
    justify-content: center;
    align-items: center;

    .current-page-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      min-width: 3rem; /* To fit at least `99/99` without changing width */
    }

    .pages-count {
      color: var(--default-foregroundDarkerColor);
    }
  }
}

@media print {
  .view-form {
    background-color: white;
  }
}
</style>
