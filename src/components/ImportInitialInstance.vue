<i18n>
    {
        "en": {
            "import_message": "Hi, this database doesn't have a main view yet. Do you want to import our admin panel?",
            "import_button": "Import"
        },
        "ru": {
            "import_message": "Привет, у этой базы ещё нет главного отображения. Хотите импортировать нашу панель администрирования?",
            "import_button": "Импортировать"
        }
    }
</i18n>

<template>
  <UiContainer v-if="!inProgress">
    <UiRow class="oz:mt-4! oz:mb-4!">
      <UiCol>
        <h5>{{ $t('import_message') }}</h5>
      </UiCol>
    </UiRow>
    <UiRow>
      <UiCol>
        <UiButton @click="importInitialInstance">{{
          $t('import_button')
        }}</UiButton>
      </UiCol>
    </UiRow>
  </UiContainer>

  <LoadingIndicator v-else wide />
</template>

<script lang="ts">
import { toNative, Vue, Component } from 'vue-facing-decorator'
import { Action, namespace } from '@/state/decorators'

import type { ICallApi } from '@/state/auth'
import LoadingIndicator from '@/components/LoadingIndicator.vue'
import { ErrorKey } from '@/state/errors'
import { snapshotColorThemes, reinjectMissingColorThemes } from '@/utils_colors'

const errors = namespace('errors')

const initialInstance = 'https://x-admin.api.ozma.org'

@Component({ components: { LoadingIndicator } })
export class ImportInitialInstance extends Vue {
  @Action('callApi') callApi!: ICallApi
  @Action('reload') reload!: () => Promise<void>
  @errors.Mutation('pushError') pushError!: ({
    key,
    error,
  }: {
    key: ErrorKey
    error: string
  }) => void

  inProgress = false

  async importInitialInstance() {
    this.inProgress = true
    try {
      // First, fetch a dump of the initial instance.
      const dumpResponse = await fetch(
        `${initialInstance}/layouts?skip_preloaded=true`,
      )
      if (dumpResponse.status !== 200) {
        throw new Error(
          `Failed to fetch initial instance dump: ${dumpResponse.statusText}`,
        )
      }
      const dump = await dumpResponse.blob()

      // Restoring the dump recreates the funapp schema and drops its color
      // themes — snapshot them first, then re-inject whatever the dump didn't
      // bring back so seeded themes (e.g. the glass ones) survive the import.
      const themesSnapshot = await snapshotColorThemes()

      await this.callApi({
        func: (api) => api.restoreSchemas(dump),
      })

      await reinjectMissingColorThemes(themesSnapshot)

      await this.reload()
      // Now, upload it to our instance.
    } catch (e) {
      this.pushError({ key: 'import_initial_instance', error: String(e) })
    } finally {
      this.inProgress = false
    }
  }
}

export default toNative(ImportInitialInstance)
</script>
