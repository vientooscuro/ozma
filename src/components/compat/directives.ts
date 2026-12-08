import {
  defineComponent,
  h,
  onMounted,
  ref,
  vModelText,
  watch,
  withDirectives,
} from 'vue'
import type { App, ObjectDirective, PropType } from 'vue'

declare module 'vue' {
  interface ComponentCustomProperties {
    uid: string
    $id(suffix?: string): string
  }
}

type EventHandler<T extends Event> = (event: T) => void
type ClickOutsideValue =
  | EventHandler<Event>
  | { handler: EventHandler<Event>; middleware?: (event: Event) => boolean }
interface Hotkeys {
  keymap: Record<string, EventHandler<KeyboardEvent>>
  enabled(event: KeyboardEvent): boolean
}

function documentDirective<T extends Event, Value>(
  eventName: string,
  handleEvent: (el: HTMLElement, event: T, value: Value) => void,
  deferRegistration = false,
): ObjectDirective<HTMLElement, Value> {
  const listeners = new WeakMap<
    HTMLElement,
    { update(value: Value): void; stop(): void }
  >()

  return {
    mounted(el, { value }) {
      let currentValue = value
      const listener = (event: Event) =>
        handleEvent(el, event as T, currentValue)
      const owner = el.ownerDocument
      const register = () => owner.addEventListener(eventName, listener)
      // Vue can mount a click-opened editor before the same click bubbles to the document.
      const registration = deferRegistration ? setTimeout(register, 0) : null
      if (registration === null) register()
      listeners.set(el, {
        update(newValue) {
          currentValue = newValue
        },
        stop() {
          if (registration !== null) clearTimeout(registration)
          owner.removeEventListener(eventName, listener)
        },
      })
    },
    updated(el, { value }) {
      listeners.get(el)?.update(value)
    },
    unmounted(el) {
      listeners.get(el)?.stop()
      listeners.delete(el)
    },
  }
}

const clickOutside = documentDirective<MouseEvent, ClickOutsideValue>(
  'click',
  (el, event, value) => {
    if (event.composedPath().includes(el)) return

    if (typeof value === 'function') {
      value(event)
    } else if (!value.middleware || value.middleware(event)) {
      value.handler(event)
    }
  },
  true,
)

const hotkey = documentDirective<KeyboardEvent, Hotkeys>(
  'keydown',
  (el, event, { keymap, enabled }) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.key === 'Process' ||
      !enabled(event)
    ) {
      return
    }

    const active = el.ownerDocument.activeElement
    if (
      active instanceof HTMLElement &&
      (active.isContentEditable || active.matches('input, textarea, select'))
    ) {
      return
    }

    const key = event.key
      .toLowerCase()
      .replace(/^arrow/, '')
      .replace(/^escape$/, 'esc')
    const combination = [
      event.ctrlKey && 'ctrl',
      event.altKey && 'alt',
      event.shiftKey && 'shift',
      event.metaKey && 'meta',
      key,
    ]
      .filter(Boolean)
      .join('+')
    const handler = keymap[combination]
    if (handler) {
      event.preventDefault()
      handler(event)
    }
  },
)

function connectDragscroll(
  el: HTMLElement,
  xOnly: boolean,
  yOnly: boolean,
  noChildDrag: boolean,
) {
  let pointer: { id: number; x: number; y: number } | undefined
  const owner = el.ownerDocument

  const stop = () => {
    pointer = undefined
  }
  const start = (event: PointerEvent) => {
    if (event.button !== 0 || event.pointerType === 'touch') return

    const target = event.target
    if (
      noChildDrag &&
      target !== el &&
      !(target instanceof Element && target.hasAttribute('data-dragscroll'))
    ) {
      return
    }

    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }
  const move = (event: PointerEvent) => {
    if (!pointer || pointer.id !== event.pointerId) return
    if ((event.buttons & 1) === 0) {
      stop()
      return
    }

    const dx = pointer.x - event.clientX
    const dy = pointer.y - event.clientY
    if (!yOnly) el.scrollLeft += dx
    if (!xOnly) el.scrollTop += dy
    pointer.x = event.clientX
    pointer.y = event.clientY
    event.preventDefault()
  }
  const end = (event: PointerEvent) => {
    if (pointer?.id === event.pointerId) stop()
  }

  el.addEventListener('pointerdown', start)
  owner.addEventListener('pointermove', move)
  owner.addEventListener('pointerup', end)
  owner.addEventListener('pointercancel', end)
  owner.defaultView?.addEventListener('blur', stop)

  return () => {
    stop()
    el.removeEventListener('pointerdown', start)
    owner.removeEventListener('pointermove', move)
    owner.removeEventListener('pointerup', end)
    owner.removeEventListener('pointercancel', end)
    owner.defaultView?.removeEventListener('blur', stop)
  }
}

const dragListeners = new WeakMap<HTMLElement, () => void>()
const dragscroll: ObjectDirective<HTMLElement, boolean> = {
  mounted(el, { value, arg, modifiers }) {
    if (value !== false) {
      dragListeners.set(
        el,
        connectDragscroll(
          el,
          Boolean(modifiers.x),
          Boolean(modifiers.y),
          arg === 'nochilddrag',
        ),
      )
    }
  },
  updated(el, { value, oldValue, arg, modifiers }) {
    if (value === oldValue) return
    dragListeners.get(el)?.()
    dragListeners.delete(el)
    if (value !== false) {
      dragListeners.set(
        el,
        connectDragscroll(
          el,
          Boolean(modifiers.x),
          Boolean(modifiers.y),
          arg === 'nochilddrag',
        ),
      )
    }
  },
  unmounted(el) {
    dragListeners.get(el)?.()
    dragListeners.delete(el)
  },
}

const TextareaAutosize = defineComponent({
  name: 'TextareaAutosize',
  props: {
    value: [String, Number] as PropType<string | number | null>,
    minHeight: { type: Number, default: 0 },
    maxHeight: { type: Number, default: 0 },
  },
  emits: { input: (_value: string) => true },
  setup(props, { emit }) {
    const textarea = ref<HTMLTextAreaElement | null>(null)

    function resize() {
      const element = textarea.value
      if (!element) return

      element.style.height = 'auto'
      const contentHeight = Math.max(element.scrollHeight + 1, props.minHeight)
      const maxHeight = props.maxHeight || Infinity
      element.style.height = `${Math.min(contentHeight, maxHeight)}px`
      element.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden'
    }

    onMounted(resize)
    watch(() => [props.value, props.minHeight, props.maxHeight], resize, {
      flush: 'post',
    })

    return () =>
      withDirectives(
        h('textarea', {
          ref: textarea,
          style: { resize: 'none' },
          onFocus: resize,
          'onUpdate:modelValue': (value: string) => {
            emit('input', value)
            resize()
          },
        }),
        [[vModelText, props.value]],
      )
  },
})

let nextComponentId = 0

export function installInteractionDirectives(app: App) {
  app.directive('click-outside', clickOutside)
  app.directive('hotkey', hotkey)
  app.directive('dragscroll', dragscroll)
  app.component('TextareaAutosize', TextareaAutosize)

  app.mixin({
    data() {
      return { uid: `uid-${++nextComponentId}` }
    },
    methods: {
      $id(suffix?: string) {
        return suffix ? `${this.uid}-${suffix}` : this.uid
      },
    },
  })
}
