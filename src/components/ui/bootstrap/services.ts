import { shallowReactive } from 'vue'

export interface BvMsgBoxOptions {
  title?: string
  okTitle?: string
  cancelTitle?: string
  okVariant?: string
  cancelVariant?: string
  centered?: boolean
  modalClass?: string
  dialogClass?: string
  contentClass?: string
  bodyClass?: string
  footerClass?: string
}

interface ToastOptions {
  id?: string
  title?: string
  variant?: string
  solid?: boolean
  noAutoHide?: boolean
  autoHideDelay?: number
  toastClass?: string
}

type DialogResult = true | false | null

interface MessageBox {
  id: number
  message: string
  options: BvMsgBoxOptions
  confirm: boolean
  resolve: (result: DialogResult) => void
}

interface Toast {
  key: number
  message: string
  options: ToastOptions
}

interface ModalHandle {
  show: () => void
  hide: () => void
}

const modals = new Map<string, ModalHandle>()
export const messageBoxes = shallowReactive<MessageBox[]>([])
export const toasts = shallowReactive<Toast[]>([])

let nextKey = 0

export function registerModal(id: string, modal: ModalHandle) {
  modals.set(id, modal)
  return () => {
    if (modals.get(id) === modal) modals.delete(id)
  }
}

function queueMessage(
  message: string,
  options: BvMsgBoxOptions,
  confirm: boolean,
) {
  return new Promise<DialogResult>((resolve) => {
    messageBoxes.push({ id: ++nextKey, message, options, confirm, resolve })
  })
}

export function finishMessageBox(box: MessageBox, result: DialogResult) {
  const index = messageBoxes.indexOf(box)
  if (index === -1) return

  messageBoxes.splice(index, 1)
  box.resolve(result)
}

export function dismissToast(key: number) {
  const index = toasts.findIndex((item) => item.key === key)
  if (index !== -1) toasts.splice(index, 1)
}

export const bvModal = {
  show(id: string) {
    modals.get(id)?.show()
  },
  hide(id: string) {
    modals.get(id)?.hide()
  },
  msgBoxOk(message: string, options: BvMsgBoxOptions = {}) {
    return queueMessage(message, options, false)
  },
  msgBoxConfirm(message: string, options: BvMsgBoxOptions = {}) {
    return queueMessage(message, options, true)
  },
}

export const bvToast = {
  toast(message: string, options: ToastOptions = {}) {
    if (options.id !== undefined) bvToast.hide(options.id)
    toasts.unshift({ key: ++nextKey, message, options })
  },
  hide(id?: string) {
    if (id === undefined) {
      toasts.splice(0)
    } else {
      const match = toasts.find((item) => item.options.id === id)
      if (match) dismissToast(match.key)
    }
  },
}
