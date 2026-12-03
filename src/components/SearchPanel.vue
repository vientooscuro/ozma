<i18n>
    {
        "en": {
            "search_placeholder": "Search"
        },
        "ru": {
            "search_placeholder": "Поиск"
        },
        "es": {
            "search_placeholder": "La búsqueda"
        }
    }
</i18n>

<template>
  <div class="search-wrapper">
    <transition name="resize-fade" @after-leave="showOpenButton = true">
      <b-form v-if="showInput" inline @submit.prevent="updateInput">
        <b-input-group size="sm" class="input-group focus-entire">
          <b-input
            ref="searchInput"
            :value="localFilterString"
            class="search-input form-control with-clear-content-button"
            :placeholder="$t('search_placeholder')"
            @update="onInput"
            @change="updateInput"
            @blur="updateInput"
            @focus="onFocus"
          />
          <b-input-group-append>
            <b-button
              class="button with-material-icon clear-content-button"
              :disabled="localFilterString.length === 0"
              variant="outline-secondary"
              @click.prevent="clearInput"
            >
              <i class="material-icons">clear</i>
            </b-button>
            <b-button
              class="button with-material-icon"
              variant="secondary"
              @click.prevent="toggleShowInput"
            >
              <i class="material-icons">search_off</i>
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
      <span class="icon material-icons">search</span>
      <span>&#8203;</span>
    </b-button>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { eventBus } from '@/eventBus'

const props = defineProps<{ filterString: string }>()
const emit = defineEmits<{ 'update:filter-string': [value: string] }>()

const showInput = ref(props.filterString !== '')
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
      searchInput.value?.focus()
    } else {
      clearInput()
    }
  },
  { flush: 'post' },
)

onBeforeUnmount(() => clearTimeout(updateTimer))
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
