'use client'

import { MENU, norm, type CategoryId, type MenuItem } from '@/data/menu'
import type { GroupAction } from '@/data/anatomy'
import { createStore, useStore } from './store'

export type MenuFilter = { category: CategoryId; ingredient: string | null; query: string; flash: number }

export const menuStore = createStore<MenuFilter>({ category: 'tomate', ingredient: null, query: '', flash: 0 })

export const useMenuFilter = () => useStore(menuStore, (s) => s)

export function matches(item: MenuItem, ingredient: string | null, query: string): boolean {
  if (ingredient && !norm(item.description).includes(norm(ingredient))) return false
  const q = norm(query.trim())
  if (q && !norm(`${item.name} ${item.description}`).includes(q)) return false
  return true
}

export function countFor(category: CategoryId, ingredient: string | null, query: string) {
  return MENU.filter((m) => m.category === category && matches(m, ingredient, query)).length
}

/** From the anatomy scene: open the menu on the right tab with the right filter. */
export function applyGroupAction(action: GroupAction) {
  if (action.type === 'category') {
    menuStore.set((s) => ({ ...s, category: action.value as CategoryId, ingredient: null, query: '', flash: s.flash + 1 }))
    return
  }
  if (action.type === 'all') {
    menuStore.set((s) => ({ ...s, category: 'tomate', ingredient: null, query: '', flash: s.flash + 1 }))
    return
  }
  const ingredient = action.value
  const t = countFor('tomate', ingredient, '')
  const c = countFor('creme', ingredient, '')
  menuStore.set((s) => ({ ...s, ingredient, query: '', category: t >= c ? 'tomate' : 'creme', flash: s.flash + 1 }))
}
