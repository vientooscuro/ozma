<i18n>
    {
        "en": {
            "search_placeholder": "Search",
            "students_placeholder": "Search by name, email or phone",
            "clear_search": "Clear search"
        },
        "ru": {
            "search_placeholder": "Поиск",
            "students_placeholder": "Поиск по имени, email, телефону",
            "clear_search": "Очистить поиск"
        },
        "es": {
            "search_placeholder": "La búsqueda",
            "students_placeholder": "Busca por nombre, correo o teléfono",
            "clear_search": "Borrar búsqueda"
        }
    }
</i18n>

<template>
  <div class="search-wrapper">
    <transition name="resize-fade" @after-leave="showOpenButton = true">
      <b-form v-if="showInput" inline @submit.prevent="updateInput">
        <b-input-group size="sm" class="input-group focus-entire">
          <AppIcon
            v-if="editorial"
            class="editorial-search-icon"
            name="search"
          />
          <b-input
            ref="searchInput"
            :value="localFilterString"
            class="search-input form-control with-clear-content-button"
            :placeholder="placeholder ?? $t('search_placeholder')"
            :aria-label="editorial ? $t('search_placeholder') : undefined"
            :aria-keyshortcuts="
              keyboardShortcut && !$isMobile ? '/' : undefined
            "
            @update="onInput"
            @change="updateInput"
            @blur="updateInput"
            @focus="onFocus"
          />
          <b-input-group-append>
            <b-button
              v-if="!editorial || localFilterString.length > 0"
              class="button with-material-icon clear-content-button"
              :disabled="localFilterString.length === 0"
              variant="outline-secondary"
              :aria-label="editorial ? $t('clear_search') : undefined"
              @click.prevent="clearInput"
            >
              <AppIcon name="clear" />
            </b-button>
            <kbd
              v-else-if="keyboardShortcut && !$isMobile"
              class="editorial-search-shortcut"
              >/</kbd
            >
            <b-button
              v-if="!expanded"
              class="button with-material-icon"
              variant="secondary"
              @click.prevent="toggleShowInput"
            >
              <AppIcon name="search_off" />
            </b-button>
          </b-input-group-append>
        </b-input-group>
      </b-form>
    </transition>

    <b-button
      v-if="showOpenButton"
      class="open-search-button button-only-icon"
      variant="light"
      @click.prevent="toggleShowInput"
    >
      <AppIcon class="icon" name="search" />
      <span>&#8203;</span>
    </b-button>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { eventBus } from '@/eventBus'

const props = withDefaults(
  defineProps<{
    filterString: string
    expanded?: boolean
    editorial?: boolean
    placeholder?: string
    keyboardShortcut?: boolean
  }>(),
  { expanded: false, editorial: false, keyboardShortcut: false },
)
const emit = defineEmits<{ 'update:filter-string': [value: string] }>()

const showInput = ref(props.expanded || props.filterString !== '')
const showOpenButton = ref(!showInput.value)
const localFilterString = ref(props.filterString)
const searchInput = ref<{ focus: () => void } | null>(null)

let updateTimer: ReturnType<typeof setTimeout> | undefined

function onInput(value: string) {
  localFilterString.value = value
  clearTimeout(updateTimer)
  updateTimer = setTimeout(() => updateInput(), 400)
}

function clearInput() {
  localFilterString.value = ''
  updateInput()
}

function onFocus() {
  eventBus.emit('form-input-focused')
}

function toggleShowInput() {
  showInput.value = !showInput.value
  if (showInput.value) {
    showOpenButton.value = false
  }
}

function updateInput() {
  clearTimeout(updateTimer)
  if (localFilterString.value !== props.filterString) {
    emit('update:filter-string', localFilterString.value)
  }
}

watch(
  showInput,
  (visible) => {
    if (visible) {
      if (!props.expanded) searchInput.value?.focus()
    } else {
      clearInput()
    }
  },
  { flush: 'post' },
)

watch(
  () => props.filterString,
  (value) => {
    if (props.editorial) localFilterString.value = value
  },
)

function onShortcut(event: KeyboardEvent) {
  if (
    !props.keyboardShortcut ||
    !searchInput.value ||
    event.key !== '/' ||
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    (event.target instanceof Element &&
      event.target.closest(
        'input, textarea, select, [contenteditable="true"], [role="dialog"]',
      ))
  )
    return

  event.preventDefault()
  searchInput.value.focus()
}

onMounted(() => document.addEventListener('keydown', onShortcut))
onBeforeUnmount(() => {
  clearTimeout(updateTimer)
  document.removeEventListener('keydown', onShortcut)
})
</script>

<style lang="scss" scoped>
.search-wrapper {
  display: flex;
  align-items: center;
  width: auto;
}

.search-input {
  background-color: var(--cell-backgroundColor);
  color: var(--cell-foregroundColor);

  ::placeholder {
    color: var(--cell-foregroundDarkerColor);
  }

  &:focus {
    background-color: var(--cell-backgroundColor);
    color: var(--cell-foregroundColor);
  }
}

.open-search-button {
  --button-backgroundColor: transparent;
  --button-backgroundDarker1Color: rgba(0, 0, 0, 0.2);
  --button-backgroundDarker2Color: rgba(0, 0, 0, 0.4);
  --button-borderColor: transparent;
}

.input-group {
  border-radius: 0.5rem;
  background-color: var(--MainBackgroundColor);
}

.resize-fade-enter-active {
  transition: all 0.025s;
}

.resize-fade-leave-active {
  transition: all 0.025s;
}

.resize-fade-enter-from,
.resize-fade-leave-to {
  opacity: 0.1;
  width: 100px;
}

.resize-fade-enter-to,
.resize-fade-leave-from {
  /* TODO: Currently input-group's width is 257px and it's inherits from some Bootstrap rules and it's not very good.
             Would be cool to make it autiresizeable by text width or something like this. */
  width: 257px;
}
</style>
