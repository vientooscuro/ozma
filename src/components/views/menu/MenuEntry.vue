<template>
  <b-col
    :md="entry.size || 12"
    class="menu-item-column"
    :class="{
      'menu-item-column--editorial': editorialMenu,
      'menu-item-column--editorial-grid': editorialGrid,
      'menu-item-column--editorial-group':
        editorialGrid && entry.content && !$ustOrEmpty(entry.name),
    }"
  >
    <template v-if="entry.content">
      <div
        :class="[
          'menu_category_block',
          'menuEntry-variant',
          'menuEntry-local-variant',
          {
            'is-mobile': $isMobile,
            'no-content-zero-level': entry.content.length === 0 && level === 1,
            two_levels_max: twoLevelsMax,
            'menu-block-untitled': !$ustOrEmpty(entry.name),
          },
        ]"
      >
        <MenuHeading
          v-if="!editorialMenu || $ustOrEmpty(entry.name)"
          :level="level + 1"
          class="menu-category-heading"
        >
          <span
            class="menu-header menuHeader-variant menuHeader-local-variant"
            :title="$ustOrEmpty(entry.name)"
          >
            {{ $ustOrEmpty(entry.name) }}
          </span>
        </MenuHeading>
        <b-row
          :class="[
            'menu_entries',
            'no-gutters',
            { first_level_entries: level === 0 },
          ]"
        >
          <MenuEntry
            v-for="(subEntry, index) in entry.content"
            :key="index"
            :entry="subEntry"
            :level="level + 1"
            :editorial-menu="editorialMenu"
            :editorial-grid="editorialGrid"
            @activate="$emit('activate')"
            @goto="$emit('goto', $event)"
          />
        </b-row>
      </div>
    </template>
    <template v-else>
      <OzmaLink
        class="menu-entry"
        :link="entry.link"
        @click="$emit('activate')"
        @goto="$emit('goto', $event)"
      >
        <i
          v-if="getIconType(entry.icon) === 'emoji'"
          class="material-icons icon emoji-icon"
        >
          {{ entry.icon }}
        </i>
        <AppIcon
          v-else
          class="icon"
          :class="{ 'no-icon': !entry.icon }"
          :name="entry.icon || (editorialMenu ? 'table' : 'chevron_right')"
        />
        <span class="name" :title="$ustOrEmpty(entry.name)">
          {{ $ustOrEmpty(entry.name) }}
        </span>
        <b-badge
          v-if="entry.badge !== undefined && entry.badge.value !== undefined"
          :class="[
            badgeVariantClassName,
            'badge-local-variant',
            $isMobile ? 'ml-auto' : 'ml-1',
          ]"
          :style="badgeVariantVariables"
          pill
          variant="light"
        >
          {{ entry.badge.value }}
        </b-badge>
        <AppIcon
          v-if="editorialMenu"
          class="editorial-menu-chevron"
          name="chevron_right"
          aria-hidden="true"
        />
      </OzmaLink>
    </template>
  </b-col>
</template>

<script lang="ts">
import { Component, Prop, Vue } from 'vue-property-decorator'

import MenuHeading from '@/components/menu/MenuHeading.vue'
import { getIconType } from '@/utils'
import {
  getColorVariantAttributeClassName,
  getColorVariantAttributeVariables,
} from '@/utils_colors'
import type { IMenuCategory, IMenuLink, MenuValue } from '@/user_views/menu'

const initialSize = 50
const scaleFactor = 0.85

@Component({ name: 'MenuEntry', components: { MenuHeading } })
export default class MenuEntry extends Vue {
  @Prop({ type: Number, required: false, default: 0 }) level!: number
  @Prop({ type: Object, required: true }) entry!: MenuValue
  @Prop({ type: Boolean, default: false }) editorialMenu!: boolean
  @Prop({ type: Boolean, default: false }) editorialGrid!: boolean

  get titleStyle(): { fontSize: string } {
    if (this.level > 0) {
      const divider = this.level / scaleFactor
      const fontSize = initialSize / divider
      return { fontSize: `${fontSize}px` }
    }
    const fontSize = initialSize
    return { fontSize: `${fontSize}px` }
  }

  private getIconType(str: string | undefined | null) {
    return getIconType(str)
  }

  private isMenuLink(entry: MenuValue): entry is IMenuLink {
    return 'link' in entry
  }

  private isMenuCategory(entry: MenuValue): entry is IMenuCategory {
    return 'content' in entry
  }

  private isEmptyMenu(entry: MenuValue): entry is IMenuCategory {
    return this.isMenuCategory(entry) && entry.content.length === 0
  }

  private get twoLevelsMax() {
    if (this.level > 0) return false
    if (
      this.isMenuCategory(this.entry) &&
      this.entry.content.some((entry) => this.isMenuCategory(entry))
    )
      return false
    if (this.isEmptyMenu(this.entry)) return false
    return true
  }

  private get badgeVariantClassName(): string | null {
    if (!this.isMenuLink(this.entry)) return null
    if (!this.entry.badge) return null

    return getColorVariantAttributeClassName(this.entry.badge.variant)
  }

  private get badgeVariantVariables(): Record<string, string> | null {
    if (!this.isMenuLink(this.entry)) return null
    if (!this.entry.badge) return null

    return getColorVariantAttributeVariables(this.entry.badge.variant)
  }
}
</script>

<style lang="scss" scoped>
@include variant-to-local('menuEntry');
@include variant-to-local('badge');
@include variant-to-local('menuHeader');

.menu-item-column {
  display: flex;
  flex-direction: column;
  padding: 0 calc(0.625rem / 2);
  @include mobile {
    padding: 0;
  }
}

.menu_category_block {
  margin-top: 0.625rem;
  height: 100%;

  &.is-mobile {
    margin: 0;
    margin-bottom: 0.75rem;
  }

  @media (max-width: 575.98px) {
    margin: 0;
    margin-top: 1rem;
    margin-bottom: 1rem;
  }
}

.no-content-zero-level {
  display: none;
}

.menu_category_block h1,
.menu_category_block h2,
.menu_category_block h3,
.menu_category_block h4,
.menu_category_block h5,
.menu_category_block h6 {
  margin-bottom: 1.25rem;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
}

.menu-entry {
  @include material-button('menuEntry');

  & {
    display: flex;
    align-items: center;
    margin-bottom: 0.25rem;
    border-color: transparent;
    border-radius: 0.25rem;
    background: transparent;
    padding-top: 0.25rem;
    padding-bottom: 0.25rem;

    width: 100%;
    max-width: 100%;
    color: var(--menuEntry-foregroundColor);
    text-decoration: none;
    box-shadow: none;
    transform: none;
  }

  &:hover:not(.disabled),
  &:focus:not(.disabled),
  &:focus-visible:not(.disabled),
  &:active:not(.disabled) {
    box-shadow: none;
    transform: none;
  }

  .icon {
    user-select: none;

    &.no-icon {
      color: var(--menuEntry-foregroundDarkerColor);
    }

    &.emoji-icon {
      font-family: initial;
    }
  }

  .name {
    margin-right: 0.35rem;
    margin-left: 0.35rem;
    overflow: hidden;
    font-size: 1rem;
    text-overflow: ellipsis;
  }
}

.first_level_entries {
  padding-left: 0 !important;
}

.first_level_entries .menu_category_block,
.two_levels_max {
  border: 1px solid var(--default-backgroundDarker1Color);
  border-radius: 0.5rem;
  background: var(--default-backgroundColor);
  padding: 1.875rem;
}

.menu_category_title {
  color: #000;
  font-weight: bold;
}

@media (max-width: 600px) {
  .menu_category_title {
    font-size: 30px !important;
  }

  .menu_entry > a {
    font-size: 20px !important;
  }
}

.menu-header {
  color: var(--menuHeader-foregroundColor);
}

::v-deep {
  .badge {
    background: var(--badge-backgroundColor) !important;
    color: var(--badge-foregroundColor) !important;
  }
}

:is(#app, .editorial-header-dropdown) .menu-item-column--editorial {
  --menu-heading-tint: var(--editorial-section-blue);
  --menu-heading-accent: var(--link);

  display: block;
  min-width: 0;

  &.menu-item-column--editorial-grid {
    padding: 0;
    max-width: none;

    > .menu_category_block:not(.menu-block-untitled) > .menu_entries {
      display: grid;
    }
  }

  &:nth-child(4n + 2) {
    --menu-heading-tint: var(--editorial-section-teal);
    --menu-heading-accent: var(--accent-500);
  }

  &:nth-child(4n + 3) {
    --menu-heading-tint: var(--editorial-section-amber);
    --menu-heading-accent: var(--warning);
  }

  &:nth-child(4n + 4) {
    --menu-heading-tint: var(--editorial-section-violet);
    --menu-heading-accent: var(--purple);
  }

  > .menu_category_block:not(.menu-block-untitled) {
    margin: 0;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-card);
    overflow: hidden;
    background: var(--surface-card);
    padding: 0;
    height: auto;
  }

  .menu-category-heading {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    border-bottom: 1px solid var(--border-subtle);
    background: var(--menu-heading-tint);
    padding: 8px 12px;
    min-height: 36px;

    &::before {
      flex: none;
      border-radius: 2px;
      background: var(--menu-heading-accent);
      width: 6px;
      height: 6px;
      content: '';
    }
  }

  .menu-header {
    color: var(--text-primary);
    font-weight: 650;
    font-size: 13px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .menu_category_block:not(.menu-block-untitled) > .menu_entries {
    row-gap: 2px;
    margin: 0;
    padding: 5px !important;
  }

  &:not(.menu-item-column--editorial-grid) > .menu_category_block > .menu_entries {
    > .menu-item-column:has(> .menu_category_block) {
      padding: 5px;
    }
  }

  > .menu-entry {
    gap: 8px;
    margin: 0;
    border-radius: var(--radius-input);
    padding: 5px 7px;
    min-height: 33px;
    color: var(--text-primary);

    &:is(:hover, :focus-visible) {
      background: var(--surface-hover);
    }

    > .icon {
      display: inline-grid;
      flex: 0 0 20px;
      place-items: center;
      font-size: 15px;
      line-height: 1;
      text-align: center;
    }

    > .name {
      flex: 1 1 auto;
      margin: 0;
      min-width: 0;
      color: var(--text-primary);
      font-size: 13px;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    > .badge {
      flex-shrink: 0;
      margin-inline-start: 0 !important;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-input);
      padding: 2px 5px;
      min-width: 19px;
      font-size: 11px;
      line-height: 1.25;
      font-variant-numeric: tabular-nums;
      text-align: center;
    }

    > .editorial-menu-chevron {
      flex: none;
      color: var(--text-muted);
      font-size: 12px;
    }

    &:focus-visible {
      outline: 2px solid var(--border-focus);
      outline-offset: -2px;
    }

    @media (pointer: coarse) {
      min-height: 44px;
    }
  }
}

#app .menu-item-column--editorial-group,
#app .menu-item-column--editorial-group > .menu_category_block,
#app .menu-item-column--editorial-group > .menu_category_block > .menu_entries {
  display: contents;
}
</style>
