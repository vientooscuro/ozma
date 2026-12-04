<i18n>
{
  "en": {
    "preview": "Preview {record}",
    "close": "Close preview",
    "loading": "Loading preview…",
    "unavailable": "Preview unavailable",
    "open": "Open full record",
    "yes": "Yes",
    "no": "No"
  },
  "ru": {
    "preview": "Просмотреть запись «{record}»",
    "close": "Закрыть предпросмотр",
    "loading": "Загрузка предпросмотра…",
    "unavailable": "Предпросмотр недоступен",
    "open": "Открыть запись полностью",
    "yes": "Да",
    "no": "Нет"
  },
  "es": {
    "preview": "Vista previa de {record}",
    "close": "Cerrar vista previa",
    "loading": "Cargando vista previa…",
    "unavailable": "Vista previa no disponible",
    "open": "Abrir el registro completo",
    "yes": "Sí",
    "no": "No"
  }
}
</i18n>

<template>
  <button
    ref="button"
    class="studio-peek-trigger"
    type="button"
    aria-haspopup="dialog"
    :aria-controls="trigger ? panelId : undefined"
    :aria-expanded="Boolean(trigger)"
    :aria-label="t('preview', { record: label })"
    :title="t('preview', { record: label })"
    @pointerdown.stop
    @mousedown.stop
    @mouseup.stop
    @click.stop="toggle"
    @dblclick.stop
    @keydown.stop
    @copy.stop
    @cut.stop
    @paste.stop
  >
    <AppIcon name="visibility" aria-hidden="true" />
  </button>

  <OzmaPopper
    v-if="trigger"
    class="oz:contents"
    :reference="trigger"
    :trigger="null"
    :force-show="true"
    :visible-arrow="false"
    :options="positionOptions"
    @created="focusRecordLink"
    @escape="close(true)"
    @document-click="close(false)"
  >
    <div
      :id="panelId"
      class="studio-peek-card"
      role="dialog"
      :aria-labelledby="`${panelId}-title`"
      @focusout="onFocusOut"
      @keydown.stop
      @copy.stop
      @cut.stop
      @paste.stop
    >
      <header class="studio-peek-card__header">
        <h2 :id="`${panelId}-title`">
          {{ (record && $ustOrEmpty(record.title)) || label }}
        </h2>
        <button
          class="studio-peek-card__close"
          type="button"
          :aria-label="t('close')"
          @click="close(true)"
        >
          <AppIcon name="close" aria-hidden="true" />
        </button>
      </header>
      <p v-if="loading" class="studio-peek-card__status" role="status">
        {{ t('loading') }}
      </p>
      <dl
        v-else-if="record?.fields.length"
        class="studio-peek-card__fields"
        tabindex="0"
      >
        <div v-for="field in record.fields" :key="field.name">
          <dt>{{ $ustOrEmpty(field.caption) || field.name }}</dt>
          <dd>{{ field.text }}</dd>
        </div>
      </dl>
      <p v-else class="studio-peek-card__status" role="status">
        {{ t('unavailable') }}
      </p>
      <footer class="studio-peek-card__footer">
        <OzmaLink
          ref="recordLink"
          class="studio-peek-card__open"
          :link="link"
          @click="close(true)"
          @goto="emit('goto', $event)"
        >
          {{ t('open') }}
          <AppIcon name="open_in_new" aria-hidden="true" />
        </OzmaLink>
      </footer>
    </div>
  </OzmaPopper>
</template>

<script setup lang="ts">
import { nextTick, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useStore } from 'vuex'

import OzmaLink from '@/components/OzmaLink'
import OzmaPopper from '@/components/common/OzmaPopper.vue'
import {
  currentFormMode,
  formModeAttributes,
} from '@/components/views/form/form_modes'
import type { ILinkHandlerParams, IQueryLink } from '@/links'
import { rawToUserString, type UserString } from '@/state/translations'
import type { ICombinedUserViewDataParams } from '@/user_views/combined'
import { fetchUserViewData } from '@/user_views/fetch'
import { formatValue } from '@/user_views/format'
import { tryDicts } from '@/utils'
import { deserializeValueFunction } from '@/values'

const props = defineProps<{ link: IQueryLink; label: string }>()
const emit = defineEmits<{
  goto: [event: Parameters<NonNullable<ILinkHandlerParams['goto']>>[0]]
}>()

interface PeekField {
  name: string
  caption: UserString | null
  text: string
}

const { t } = useI18n({ useScope: 'local' })
const store = useStore()
const panelId = useId()
const button = useTemplateRef<HTMLButtonElement>('button')
const recordLink = useTemplateRef<InstanceType<typeof OzmaLink>>('recordLink')
const trigger = shallowRef<HTMLElement>()
const loading = ref(false)
const record = shallowRef<{ title: UserString | null; fields: PeekField[] }>()

const positionOptions = {
  placement: 'bottom-start',
  modifiers: { offset: { offset: '0, 6' }, preventOverflow: { padding: 8 } },
} as const

const openFrom = (element: HTMLElement) => {
  trigger.value = element
}

const close = (restoreFocus: boolean) => {
  const origin = trigger.value
  trigger.value = undefined
  if (restoreFocus) origin?.focus({ preventScroll: true })
}

const toggle = () => {
  if (trigger.value) close(true)
  else if (button.value) openFrom(button.value)
}

const focusRecordLink = async () => {
  await nextTick()
  const link = recordLink.value?.$el as HTMLElement | undefined
  link?.focus({ preventScroll: true })
}

const onFocusOut = (event: FocusEvent) => {
  const target = event.relatedTarget
  if (
    target instanceof Node &&
    !(event.currentTarget as HTMLElement).contains(target) &&
    target !== button.value
  ) {
    close(false)
  }
}

defineExpose({ openFrom })

const readRecord = ({
  args,
  attributes,
  columnAttributes,
  info,
  rows,
}: ICombinedUserViewDataParams) => {
  if (attributes['type'] !== 'form' || rows?.length !== 1) return undefined
  const row = rows[0]
  if (row.mainId !== undefined && row.mainId !== args.args?.['id'])
    return undefined

  const mode = currentFormMode({
    args,
    attributes,
    argumentsMap: Object.fromEntries(
      info.arguments.map((arg) => [arg.name, arg]),
    ),
  })
  const viewAttributes = formModeAttributes(attributes, mode)
  const fields: PeekField[] = []
  for (const [index, column] of info.columns.entries()) {
    const value = row.values[index]
    const raw = value?.value
    if (raw == null || !['string', 'number', 'boolean'].includes(typeof raw))
      continue

    const columnAttrs = formModeAttributes(columnAttributes[index], mode)
    const getColumnAttr = (name: string) =>
      tryDicts(name, columnAttrs, viewAttributes)
    const scope = getColumnAttr('form_mode_scope')
    const gridVisible = getColumnAttr('visible')
    const getCellAttr = (name: string) =>
      tryDicts(
        name,
        value.attributes,
        columnAttrs,
        row.attributes,
        viewAttributes,
      )
    const control = getCellAttr('control')
    if (
      !(gridVisible ?? true) ||
      !(getCellAttr('visible') ?? true) ||
      (typeof scope === 'string' && scope !== mode) ||
      (control != null && control !== 'static_text') ||
      ['array', 'json'].includes(column.valueType.type)
    )
      continue

    const deserialize = deserializeValueFunction(column.valueType)
    const displayedValue = deserialize ? deserialize(raw) : raw
    const text =
      typeof raw === 'boolean'
        ? t(raw ? 'yes' : 'no')
        : formatValue(
            column.valueType,
            { ...value, value: displayedValue },
            { getCellAttr },
          ).trim()
    if (text && text !== props.label) {
      fields.push({
        name: column.name,
        caption: rawToUserString(getColumnAttr('caption')),
        text: text.length > 180 ? `${text.slice(0, 180)}…` : text,
      })
      if (fields.length === 6) break
    }
  }
  return { title: rawToUserString(attributes['title']), fields }
}

watch(
  [trigger, () => props.link.query.args],
  async ([origin, args], _, onCleanup) => {
    record.value = undefined
    loading.value = Boolean(origin)
    if (!origin) return

    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    try {
      const data = await fetchUserViewData(store, args, { chunk: { limit: 1 } })
      if (!cancelled) record.value = readRecord(data)
    } catch {
      // The regular link remains available if the record cannot be previewed.
    } finally {
      if (!cancelled) loading.value = false
    }
  },
)
</script>

<style lang="scss" scoped>
.studio-peek-trigger,
.studio-peek-card__close {
  display: inline-grid;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: var(--radius-button);
  background: transparent;
  padding: 0;
  width: 1.75rem;
  height: 1.75rem;
  color: var(--text-secondary);

  &:hover,
  &[aria-expanded='true'] {
    background: var(--surface-hover);
    color: var(--studio-accent);
  }

  :deep(.material-icons) {
    font-size: 1.05rem;
  }
}

.studio-peek-card {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  box-shadow: var(--studio-panel-shadow);
  border: 1px solid var(--border-default);
  border-top: 2px solid var(--studio-accent);
  border-radius: var(--radius-card);
  background: var(--surface-card);
  width: min(22rem, calc(100vw - 1rem));
  max-height: min(25rem, calc(50dvh - 2rem));
  overflow: hidden;
  color: var(--text-primary);
  font-size: 0.875rem;
}

.studio-peek-card__header,
.studio-peek-card__footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.875rem;
}

.studio-peek-card__header h2 {
  margin: 0;
  font: 700 1.1rem / 1.25 var(--studio-heading);
  overflow-wrap: anywhere;
}

.studio-peek-card__fields,
.studio-peek-card__status {
  margin: 0;
  border-top: 1px solid var(--border-subtle);
  padding: 0.625rem 0.875rem;
}

.studio-peek-card__fields {
  overflow: auto;
  overscroll-behavior: contain;
}

.studio-peek-card__fields > div {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 0.75rem;
  padding-block: 0.25rem;
  overflow-wrap: anywhere;
}

.studio-peek-card__fields dt,
.studio-peek-card__status {
  color: var(--text-secondary);
}

.studio-peek-card__fields dd {
  margin: 0;
}

.studio-peek-card__footer {
  justify-content: flex-end;
  border-top: 1px solid var(--border-subtle);
}

.studio-peek-card__open {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  border-radius: var(--radius-button);
  padding: 0.25rem;
  color: var(--studio-accent);
  font-weight: 600;
}

.studio-peek-trigger:focus-visible,
.studio-peek-card :is(button, a, dl):focus-visible {
  outline: 2px solid var(--border-focus);
  outline-offset: -2px;
}

@media (pointer: coarse) {
  .studio-peek-trigger,
  .studio-peek-card__close {
    width: 2.25rem;
    height: 2rem;
  }
}
</style>
