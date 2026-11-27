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
            :placeholder="
              $t(studentsList ? 'students_placeholder' : 'search_placeholder')
            "
            :aria-label="editorial ? $t('search_placeholder') : undefined"
            :aria-keyshortcuts="
              keyboardShortcut && !$isMobile ? '/' : undefined
            "
            @update="
              localFilterString = $event
              debouncedUpdateInput()
            "
            @change="updateInput"
            @blur="updateInput"
            @focus="$root.$emit('form-input-focused')"
          />
          <b-input-group-append>
            <b-button
              v-if="!editorial || localFilterString.length > 0"
              class="button with-material-icon clear-content-button"
              :disabled="localFilterString.length === 0"
              variant="outline-secondary"
              :aria-label="editorial ? $t('clear_search') : undefined"
              @click.prevent="
                localFilterString = ''
                updateInput()
              "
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

<script lang="ts">
import { Component, Prop, Vue, Watch } from 'vue-property-decorator'
import { Debounce } from 'vue-debounce-decorator'

@Component
export default class SearchPanel extends Vue {
  @Prop({ type: String, required: true }) filterString!: string
  // Always-open visible field (glass2 toolbar card). Default keeps the
  // legacy icon-toggle behavior byte-identical.
  @Prop({ type: Boolean, default: false }) expanded!: boolean
  @Prop({ type: Boolean, default: false }) editorial!: boolean
  @Prop({ type: Boolean, default: false }) studentsList!: boolean
  @Prop({ type: Boolean, default: false }) keyboardShortcut!: boolean

  private showInput = false
  private showOpenButton = true
  private localFilterString = ''

  created() {
    this.showInput = this.expanded || this.filterString !== ''
    this.showOpenButton = !this.expanded && this.filterString === ''
    this.localFilterString = this.filterString
  }

  mounted() {
    if (this.keyboardShortcut) {
      document.addEventListener('keydown', this.onShortcut)
    }
  }

  beforeDestroy() {
    if (this.keyboardShortcut) {
      document.removeEventListener('keydown', this.onShortcut)
    }
  }

  private onShortcut = (event: KeyboardEvent) => {
    if (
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
    ) {
      return
    }

    event.preventDefault()
    ;(this.$refs.searchInput as HTMLElement | undefined)?.focus()
  }

  @Watch('filterString')
  private updateEditorialFilterString(value: string) {
    if (this.editorial) this.localFilterString = value
  }

  private toggleShowInput() {
    this.showInput = !this.showInput
    if (this.showInput === true) {
      this.showOpenButton = false
    }
  }

  private updateInput() {
    if (this.localFilterString !== this.filterString) {
      this.$emit('update:filter-string', this.localFilterString)
    }
  }

  @Debounce(400)
  private debouncedUpdateInput() {
    this.updateInput()
  }

  @Watch('showInput')
  private setFocusOnField(newValue: boolean, oldValue: boolean) {
    if (newValue === oldValue) return

    if (newValue) {
      /* Always-visible (expanded) search must not steal focus on mount;
         autofocus is only for the explicit icon-click reveal. */
      if (!this.expanded) {
        this.$nextTick(() => (this.$refs.searchInput as HTMLElement).focus())
      }
    } else {
      this.localFilterString = ''
      this.updateInput()
    }
  }
}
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

.resize-fade-enter,
.resize-fade-leave-to {
  opacity: 0.1;
  width: 100px;
}

.resize-fade-enter-to,
.resize-fade-leave {
  /* TODO: Currently input-group's width is 257px and it's inherits from some Bootstrap rules and it's not very good.
             Would be cool to make it autiresizeable by text width or something like this. */
  width: 257px;
}
</style>
