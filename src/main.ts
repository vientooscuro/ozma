import { createApp } from 'vue'
import { createStore, type Store } from 'vuex'
import { installInteractionDirectives } from '@/components/compat/directives'
import { controls } from '@/components/ui/controls'
import { layoutComponents } from '@/components/ui/grid'
import { DialogWindow, tooltip } from '@/components/ui/overlays'
import { installModal } from '@/components/modal/modalService'

import * as Modules from '@/modules'
import { setHeadTitle, setHeadMeta } from '@/elements'

import UserView from '@/components/UserView.vue'
import OzmaLink from '@/components/OzmaLink'
import ButtonsPanel from '@/components/panels/ButtonsPanel.vue'
import ButtonGroup from '@/components/buttons/ButtonGroup.vue'
import FormControl from '@/components/FormControl.vue'
import AppIcon from '@/components/AppIcon.vue'
import { VueIsMobile } from '@/components'
import App from '@/App.vue'

import authModule from '@/state/auth'
import settingsModule from '@/state/settings'
import entitiesModule from '@/state/entities'
import entriesModule from '@/state/entries'
import stagingChangesModule from '@/state/staging_changes'
import queryModule from '@/state/query'
import errorsModule from '@/state/errors'
import reloadModule from '@/state/reload'
import windowsModule from '@/state/windows'
import translationsModule, { installUserString } from '@/state/translations'
import mainMenuModule from '@/state/main_menu'

import '@/styles/tailwind.css'
import '@/styles/style.scss'

export const store = createStore({
  // Big performance hog on dev!
  // strict: process.env["NODE_ENV"] !== "production",
  modules: {
    auth: authModule,
    settings: settingsModule,
    entities: entitiesModule,
    entries: entriesModule,
    staging: stagingChangesModule,
    query: queryModule,
    errors: errorsModule,
    reload: reloadModule,
    windows: windowsModule,
    translations: translationsModule,
    mainMenu: mainMenuModule,
  },
})

const getThemeHeaderValue = (): string => {
  const themeRef = (store.state as any)?.settings?.currentThemeRef

  if (
    themeRef !== null &&
    themeRef !== undefined &&
    typeof themeRef.schema === 'string' &&
    typeof themeRef.name === 'string'
  ) {
    return `${themeRef.schema}.${themeRef.name}`
  }

  try {
    const rawStored = localStorage.getItem('preferredTheme')
    if (rawStored !== null) {
      const stored = JSON.parse(rawStored) as {
        schema?: unknown
        name?: unknown
      }
      if (
        typeof stored.schema === 'string' &&
        typeof stored.name === 'string'
      ) {
        return `${stored.schema}.${stored.name}`
      }
    }
  } catch {
    // Ignore malformed localStorage value.
  }

  // The instance's default theme arrives after the first requests, so take the
  // one cached with the styles, or current_theme() in user views would be wrong.
  try {
    const rawCache = localStorage.getItem('themeStylesCache')
    if (rawCache !== null) {
      const cached = JSON.parse(rawCache) as { theme?: unknown }
      if (typeof cached.theme === 'string' && cached.theme !== '') {
        return cached.theme
      }
    }
  } catch {
    // Ignore malformed localStorage value.
  }

  return 'default'
}

;(store.state as any).auth.api.extraHeaders = () => ({
  'X-OzmaDB-Theme': getThemeHeaderValue(),
})

const CHUNK_RELOAD_KEY = 'ozma:chunk-reload-once'
let hasAttemptedChunkReload = false

const extractErrorMessage = (error: unknown): string => {
  if (typeof error === 'string') {
    return error
  }

  if (error instanceof Error) {
    return `${error.name}: ${error.message}`
  }

  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') {
      return message
    }
  }

  return ''
}

const isChunkLoadError = (error: unknown): boolean => {
  const message = extractErrorMessage(error).toLowerCase()
  return (
    message.includes('chunkloaderror') ||
    message.includes('loading chunk') ||
    message.includes('failed to fetch dynamically imported module')
  )
}

const didAttemptChunkReload = (): boolean => {
  if (hasAttemptedChunkReload) {
    return true
  }

  try {
    if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1') {
      hasAttemptedChunkReload = true
      return true
    }
  } catch {
    // sessionStorage might be unavailable (privacy mode / browser policy).
  }

  return false
}

const markChunkReloadAttempt = (): void => {
  hasAttemptedChunkReload = true

  try {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, '1')
  } catch {
    // Ignore storage write errors and still proceed with reload.
  }
}

const reloadOnChunkLoadError = (error: unknown): void => {
  if (!isChunkLoadError(error) || didAttemptChunkReload()) {
    return
  }

  markChunkReloadAttempt()
  window.location.reload()
}

const application = createApp(App)
application.config.performance = import.meta.env.DEV
application.use(store)
application.use(Modules.router)
application.use(Modules.i18nPlugin)
application.use(VueIsMobile)
installInteractionDirectives(application)
for (const [name, component] of Object.entries({
  ...controls,
  ...layoutComponents,
})) {
  application.component(name, component)
}
application.component('UiDialog', DialogWindow)
application.directive('tooltip', tooltip)
installModal(application)
installUserString(application)

application.component('UserView', UserView)
application.component('ButtonsPanel', ButtonsPanel)
application.component('ButtonGroup', ButtonGroup)
application.component('FormControl', FormControl)
application.component('OzmaLink', OzmaLink)
application.component('AppIcon', AppIcon)

application.directive('visible', (el: HTMLElement, binding) => {
  el.style.visibility = binding.value ? 'visible' : 'hidden'
})

Modules.router.beforeResolve((to, from, next) => {
  // Reset page title and meta tags
  const titleDefault = 'ozma.io — a low-code platform for CRM and ERP solutions'
  const descriptionDefault =
    'ozma.io — an enterprise-level CRM and ERP platform, less expensive than Salesforce and Microsoft, fully customizable by any developer in a few hours.'
  setHeadTitle('ozma.io — a low-code platform for CRM and ERP solutions')
  setHeadMeta('name', 'description', descriptionDefault)
  setHeadMeta('property', 'og:title', titleDefault)
  setHeadMeta('property', 'og:description', descriptionDefault)
  setHeadMeta('property', 'twitter:title', titleDefault)
  setHeadMeta('property', 'twitter:description', descriptionDefault)
  next()
})

Modules.router.onError((error) => {
  reloadOnChunkLoadError(error)
})

window.addEventListener('error', (event) => {
  reloadOnChunkLoadError(event.error ?? event.message)
})

window.addEventListener('vite:preloadError', (event) => {
  reloadOnChunkLoadError(event.payload)
})

window.addEventListener('unhandledrejection', (event) => {
  reloadOnChunkLoadError(event.reason)
})

export const app = application.mount('#ozma-root')

declare module 'vue' {
  interface ComponentCustomProperties {
    $store: Store<any>
  }
}
