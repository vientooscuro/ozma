import type { App } from 'vue'
import BModal from './BModal.vue'
import BootstrapOverlays from './BootstrapOverlays.vue'
import { controls } from './controls'
import { bvModal, bvToast } from './services'
import { tooltip } from './tooltip'
import './styles.css'

export { BootstrapOverlays, bvModal, bvToast }
export type { BvMsgBoxOptions } from './services'

export function installBootstrapComponents(app: App) {
  for (const [name, component] of Object.entries(controls)) {
    app.component(name, component)
  }
  app.component('BModal', BModal)
  app.directive('b-tooltip', tooltip)
  app.config.globalProperties.$bvModal = bvModal
  app.config.globalProperties.$bvToast = bvToast
}

declare module 'vue' {
  interface ComponentCustomProperties {
    $bvModal: typeof bvModal
    $bvToast: typeof bvToast
  }
}
