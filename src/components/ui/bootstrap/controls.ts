/* eslint-disable vue/one-component-per-file -- Small Bootstrap markup components share this registry. */
import {
  defineComponent,
  h,
  onMounted,
  ref,
  useId,
  watch,
  type PropType,
} from 'vue'

const responsiveWidths = ['sm', 'md', 'lg', 'xl'] as const
const columnWidth = [String, Number, Boolean]
const controlValue = [String, Number]

function element(tag: string, className: string) {
  return defineComponent({
    setup(_props, { slots }) {
      return () => h(tag, { class: className }, slots.default?.())
    },
  })
}

function textControl(tag: 'input' | 'textarea') {
  return defineComponent({
    props: {
      value: controlValue,
      modelValue: controlValue,
      size: String,
    },
    emits: ['input', 'update', 'update:modelValue', 'change'],
    setup(props, { emit, expose }) {
      const node = ref<HTMLInputElement | HTMLTextAreaElement | null>(null)
      let composing = false
      const onInput = (event: Event) => {
        if (composing) return

        const value = (event.target as HTMLInputElement | HTMLTextAreaElement)
          .value
        emit('input', value)
        emit('update', value)
        emit('update:modelValue', value)
      }

      expose({
        focus: () => node.value?.focus(),
        blur: () => node.value?.blur(),
      })

      return () =>
        h(tag, {
          ref: node,
          class: ['form-control', props.size && `form-control-${props.size}`],
          value:
            props.modelValue !== undefined
              ? props.modelValue
              : (props.value ?? ''),
          onInput,
          onChange: (event: Event) =>
            emit(
              'change',
              (event.target as HTMLInputElement | HTMLTextAreaElement).value,
            ),
          onCompositionstart: () => {
            composing = true
          },
          onCompositionend: (event: CompositionEvent) => {
            if (composing) {
              composing = false
              onInput(event)
            }
          },
        })
    },
  })
}

export const BButton = defineComponent({
  props: {
    block: Boolean,
    size: String,
    type: { type: String, default: 'button' },
    variant: { type: String, default: 'secondary' },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'button',
        {
          type: props.type,
          class: [
            'btn',
            `btn-${props.variant}`,
            props.size && `btn-${props.size}`,
            { 'btn-block': props.block },
          ],
        },
        slots.default?.(),
      )
  },
})

const BContainer = defineComponent({
  props: { fluid: Boolean },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        { class: props.fluid ? 'container-fluid' : 'container' },
        slots.default?.(),
      )
  },
})

const BCol = defineComponent({
  props: {
    cols: [String, Number],
    size: [String, Number],
    sm: columnWidth,
    md: columnWidth,
    lg: columnWidth,
    xl: columnWidth,
  },
  setup(props, { slots }) {
    return () => {
      const width = props.cols ?? props.size
      const classes = responsiveWidths.flatMap((breakpoint) => {
        const value = props[breakpoint]
        if (value === undefined || value === false) return []
        return value === true || value === ''
          ? [`col-${breakpoint}`]
          : [`col-${breakpoint}-${value}`]
      })
      if (width !== undefined) {
        classes.push(`col-${width}`)
      } else if (classes.length === 0) {
        classes.push('col')
      }

      return h('div', { class: classes }, slots.default?.())
    }
  },
})

const BForm = defineComponent({
  props: { inline: Boolean },
  setup(props, { slots }) {
    return () =>
      h('form', { class: { 'form-inline': props.inline } }, slots.default?.())
  },
})

const BFormGroup = defineComponent({
  props: { label: String, labelFor: String },
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'form-group' }, [
        props.label &&
          h(
            props.labelFor ? 'label' : 'div',
            { for: props.labelFor },
            props.label,
          ),
        slots.default?.(),
      ])
  },
})

const BFormCheckbox = defineComponent({
  inheritAttrs: false,
  props: { id: String, modelValue: Boolean },
  emits: ['update:modelValue'],
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId()

    return () => {
      const id = props.id ?? generatedId
      return h('div', { class: 'custom-control custom-checkbox' }, [
        h('input', {
          ...attrs,
          id,
          class: ['custom-control-input', attrs.class],
          checked: props.modelValue,
          type: 'checkbox',
          onChange: (event: Event) =>
            emit(
              'update:modelValue',
              (event.target as HTMLInputElement).checked,
            ),
        }),
        h(
          'label',
          { for: id, class: 'custom-control-label' },
          slots.default?.(),
        ),
      ])
    }
  },
})

const BFormFile = defineComponent({
  props: { modelValue: Object as PropType<File | null> },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const input = ref<HTMLInputElement | null>(null)
    watch(
      () => props.modelValue,
      (file) => {
        if (file === null && input.value) input.value.value = ''
      },
    )
    return () =>
      h('input', {
        ref: input,
        type: 'file',
        class: 'form-control-file',
        onChange: (event: Event) =>
          emit(
            'update:modelValue',
            (event.target as HTMLInputElement).files?.[0] ?? null,
          ),
      })
  },
})

const BInputGroup = defineComponent({
  props: { size: String },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        { class: ['input-group', props.size && `input-group-${props.size}`] },
        slots.default?.(),
      )
  },
})

const BInput = textControl('input')
const BTextarea = textControl('textarea')

interface SelectOption {
  value: string | number
  text: string
}

const BSelect = defineComponent({
  props: {
    value: controlValue,
    modelValue: controlValue,
    size: String,
    options: { type: Array as PropType<SelectOption[]>, required: true },
  },
  emits: ['input', 'update:modelValue', 'change'],
  setup(props, { emit }) {
    return () => {
      const value = props.modelValue ?? props.value
      return h(
        'select',
        {
          class: ['custom-select', props.size && `custom-select-${props.size}`],
          onChange: (event: Event) => {
            const option =
              props.options[(event.target as HTMLSelectElement).selectedIndex]
            if (option) {
              emit('input', option.value)
              emit('update:modelValue', option.value)
              emit('change', option.value)
            }
          },
        },
        props.options.map((option) =>
          h(
            'option',
            {
              key: option.value,
              value: option.value,
              selected: option.value === value,
            },
            option.text,
          ),
        ),
      )
    }
  },
})

function variantElement(
  tag: 'span' | 'button',
  className: string,
  defaultVariant?: string,
) {
  return defineComponent({
    props: {
      variant: { type: String, default: defaultVariant },
      pill: Boolean,
    },
    setup(props, { slots }) {
      return () =>
        h(
          tag,
          {
            type: tag === 'button' ? 'button' : undefined,
            class: [
              className,
              props.variant && `${className}-${props.variant}`,
              { 'badge-pill': props.pill },
            ],
          },
          slots.default?.(),
        )
    },
  })
}

const BAlert = defineComponent({
  props: {
    show: Boolean,
    dismissible: Boolean,
    variant: { type: String, default: 'info' },
  },
  emits: ['dismissed'],
  setup(props, { emit, slots }) {
    const dismissed = ref(false)
    watch(
      () => props.show,
      () => {
        dismissed.value = false
      },
    )
    return () =>
      props.show && !dismissed.value
        ? h(
            'div',
            {
              role: 'alert',
              class: [
                'alert',
                `alert-${props.variant}`,
                { 'alert-dismissible': props.dismissible },
              ],
            },
            [
              props.dismissible &&
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'close',
                    'aria-label': 'Close',
                    onClick: () => {
                      dismissed.value = true
                      emit('dismissed')
                    },
                  },
                  '×',
                ),
              slots.default?.(),
            ],
          )
        : null
  },
})

const BSpinner = defineComponent({
  props: { label: String, small: Boolean },
  setup(props) {
    return () =>
      h(
        'span',
        {
          class: ['spinner-border', { 'spinner-border-sm': props.small }],
          role: 'status',
        },
        props.label
          ? [h('span', { class: 'oz:sr-only' }, props.label)]
          : undefined,
      )
  },
})

const BSkeleton = defineComponent({
  props: { type: { type: String, default: 'text' } },
  setup(props) {
    return () =>
      h('div', {
        class: [
          'b-skeleton',
          `b-skeleton-${props.type}`,
          'b-skeleton-animate-wave',
        ],
        'aria-hidden': 'true',
      })
  },
})

const BOverlay = defineComponent({
  props: {
    show: Boolean,
    variant: { type: String, default: 'light' },
    opacity: { type: [String, Number], default: 0.85 },
    blur: String,
    rounded: String,
    zIndex: { type: [Number, String], default: 10 },
  },
  emits: ['shown', 'hidden'],
  setup(props, { slots, emit }) {
    onMounted(() => {
      if (props.show) emit('shown')
    })
    watch(
      () => props.show,
      (show) => {
        if (show) {
          emit('shown')
        } else {
          emit('hidden')
        }
      },
      { flush: 'post' },
    )
    return () =>
      h(
        'div',
        { class: 'b-overlay-wrap oz:relative', 'aria-busy': props.show },
        [
          slots.default?.(),
          props.show &&
            h(
              'div',
              {
                class: 'b-overlay oz:absolute oz:inset-0',
                style: { zIndex: props.zIndex },
              },
              [
                h('div', {
                  class: [
                    `bg-${props.variant}`,
                    props.rounded && `rounded-${props.rounded}`,
                    'oz:absolute oz:inset-0',
                  ],
                  style: {
                    opacity: props.opacity,
                    backdropFilter: props.blur
                      ? `blur(${props.blur})`
                      : undefined,
                  },
                }),
                h(
                  'div',
                  {
                    class:
                      'oz:absolute oz:inset-0 oz:flex oz:items-center oz:justify-center',
                  },
                  slots.overlay?.() ?? h(BSpinner),
                ),
              ],
            ),
        ],
      )
  },
})

export const controls = {
  BAlert,
  BBadge: variantElement('span', 'badge', 'secondary'),
  BButton,
  BCol,
  BContainer,
  BForm,
  BFormCheckbox,
  BFormFile,
  BFormGroup,
  BFormInput: BInput,
  BFormTextarea: BTextarea,
  BInput,
  BInputGroup,
  BInputGroupAppend: element('div', 'input-group-append'),
  BInputGroupText: element('div', 'input-group-text'),
  BListGroup: element('div', 'list-group'),
  BListGroupItem: variantElement('button', 'list-group-item'),
  BOverlay,
  BRow: element('div', 'row'),
  BSelect,
  BSkeleton,
  BSpinner,
  BTextarea,
}
