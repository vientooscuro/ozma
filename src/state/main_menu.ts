import { Module } from 'vuex'
import FunDBAPI, { IViewExprResult } from '@ozma-io/ozmadb-js/client'

import { IRef, waitTimeout } from '@/utils'
import { CancelledError } from '@/modules'
import type { Link, IAttrToLinkOpts } from '@/links'
import { rawToUserString, UserString } from '@/state/translations'
import { convertNewMenu, convertOldMenu } from '@/user_views/menu'
import type { IMenuLink, MenuValue } from '@/user_views/menu'

// Brand-bar tabs (Phase 2 §5): one tab per main-menu category. Loaded once
// from the same user view the menu screen renders (user.main) and cached
// for the session.

export interface IBrandBarTab {
  name: UserString
  // Category entries shown in the tab dropdown. Empty for loose top-level
  // links, which navigate directly via `directLink`.
  entries: IMenuLink[]
  directLink: Link | null
}

// Same options Menu.vue uses for the user.main view (homeSchema comes from
// the named ref's schema).
const linkOpts: IAttrToLinkOpts = {
  homeSchema: 'user',
  defaultTarget: 'root',
}

// The bar has a single dropdown level, so sub-categories are flattened.
const collectEntries = (content: MenuValue[]): IMenuLink[] =>
  content.flatMap((entry) =>
    'content' in entry ? collectEntries(entry.content) : [entry],
  )

const toTab = (entry: MenuValue): IBrandBarTab =>
  'content' in entry
    ? {
        name: entry.name,
        entries: collectEntries(entry.content),
        directLink: null,
      }
    : { name: entry.name, entries: [], directLink: entry.link }

// A wrapper level is a single entry with a blank name whose `content`
// holds the real categories (the local user.main is shaped this way).
const isBlankName = (name: UserString | null): boolean =>
  name === null || (typeof name === 'string' && name.trim() === '')

const parseNewMenu = (res: IViewExprResult): IBrandBarTab[] => {
  let rawEntries: unknown[] = res.result.rows.flatMap((row): unknown[] => {
    const rawMenu = row.values[0].value
    return rawMenu instanceof Array
      ? rawMenu
      : typeof rawMenu === 'object' && rawMenu !== null
        ? [rawMenu]
        : []
  })

  // Unwrap blank wrapper levels before extracting tabs, so the wrapper
  // itself never becomes an empty-captioned tab. Bounded to avoid looping
  // on pathological data.
  for (let unwrap = 0; unwrap < 3 && rawEntries.length === 1; unwrap++) {
    const rawOnly = rawEntries[0]
    if (typeof rawOnly !== 'object' || rawOnly === null) break
    const only = rawOnly as Record<string, unknown>
    if (!(only.content instanceof Array)) break
    if (!isBlankName(rawToUserString(only.name))) break
    rawEntries = only.content
  }

  return convertNewMenu(rawEntries, linkOpts).map(toTab)
}

const parseOldMenu = (res: IViewExprResult): IBrandBarTab[] =>
  convertOldMenu(
    res.result.rows,
    {
      categoryType: res.info.columns[0].valueType,
      buttonType: res.info.columns[1].valueType,
      attributes: res.result.attributes,
      buttonAttributes: res.result.columnAttributes[1],
    },
    linkOpts,
  ).map(toTab)

export interface IMainMenuState {
  tabs: IBrandBarTab[] | null
  pending: Promise<IBrandBarTab[]> | null
}

const mainMenuModule: Module<IMainMenuState, {}> = {
  namespaced: true,
  state: {
    tabs: null,
    pending: null,
  },
  mutations: {
    setTabs: (state, tabs: IBrandBarTab[]) => {
      state.tabs = tabs
      state.pending = null
    },
    setPending: (state, pending: Promise<IBrandBarTab[]> | null) => {
      state.pending = pending
    },
    clearTabs: (state) => {
      state.tabs = null
      state.pending = null
    },
  },
  actions: {
    getMainMenu: ({ state, commit, dispatch }): Promise<IBrandBarTab[]> => {
      if (state.tabs !== null) {
        return Promise.resolve(state.tabs)
      }
      if (state.pending !== null) {
        return state.pending
      }
      const pending: IRef<Promise<IBrandBarTab[]>> = {}
      pending.ref = (async () => {
        await waitTimeout() // Delay so the promise gets saved to `pending` first.
        try {
          const res = (await dispatch(
            'callApi',
            {
              func: (api: FunDBAPI) =>
                api.getNamedUserView({ schema: 'user', name: 'main' }),
            },
            { root: true },
          )) as IViewExprResult
          if (state.pending !== pending.ref) {
            throw new CancelledError()
          }
          const tabs =
            res.info.columns.length === 1
              ? parseNewMenu(res)
              : res.info.columns.length === 2
                ? parseOldMenu(res)
                : []
          commit('setTabs', tabs)
          return tabs
        } catch (e) {
          if (state.pending === pending.ref) {
            commit('clearTabs')
          }
          throw e
        }
      })()
      commit('setPending', pending.ref)
      return pending.ref
    },
  },
}

export default mainMenuModule
