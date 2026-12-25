'use client'

import { MENU, SUPPLEMENT_PRICE, isPizza, type MenuItem } from '@/data/menu'
import { createStore, useStore } from './store'

export type CartLine = {
  key: string
  itemId: string
  qty: number
  choice?: string
  extras: string[]
}

export type Mode = 'retrait' | 'livraison'

type CartState = {
  lines: CartLine[]
  open: boolean
  /** incremented on every add: drives the cart button "bump" */
  pulse: number
  hydrated: boolean
}

const STORAGE_KEY = 'azzo-panier-v1'
const byId = new Map(MENU.map((m) => [m.id, m]))

export const getItem = (id: string): MenuItem | undefined => byId.get(id)

export const lineKey = (itemId: string, choice: string | undefined, extras: string[]) =>
  [itemId, choice ?? '', [...extras].sort().join('+')].join('|')

export const unitPrice = (line: Pick<CartLine, 'itemId' | 'extras'>) => {
  const item = byId.get(line.itemId)
  if (!item) return 0
  return item.price + (isPizza(item) ? line.extras.length * SUPPLEMENT_PRICE : 0)
}

export const cartStore = createStore<CartState>({ lines: [], open: false, pulse: 0, hydrated: false })

function persist(lines: CartLine[]) {
  try {
    // Seul le contenu du panier est gardé sur l'appareil (aucune donnée personnelle).
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
  } catch {
    /* stockage indisponible : panier en mémoire seulement */
  }
}

export function hydrateCart() {
  if (cartStore.get().hydrated) return
  let lines: CartLine[] = []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        lines = parsed
          .filter(
            (l): l is CartLine =>
              !!l &&
              typeof l === 'object' &&
              typeof (l as CartLine).itemId === 'string' &&
              byId.has((l as CartLine).itemId) &&
              Number.isInteger((l as CartLine).qty) &&
              (l as CartLine).qty > 0 &&
              Array.isArray((l as CartLine).extras),
          )
          .map((l) => ({ ...l, qty: Math.min(l.qty, 50), key: lineKey(l.itemId, l.choice, l.extras) }))
      }
    }
  } catch {
    lines = []
  }
  cartStore.set((s) => ({ ...s, lines, hydrated: true }))
}

function setLines(fn: (lines: CartLine[]) => CartLine[], bump = false) {
  cartStore.set((s) => {
    const lines = fn(s.lines)
    persist(lines)
    return { ...s, lines, pulse: bump ? s.pulse + 1 : s.pulse }
  })
}

export const cart = {
  add(itemId: string, opts: { choice?: string; extras?: string[]; qty?: number } = {}) {
    const extras = opts.extras ?? []
    const key = lineKey(itemId, opts.choice, extras)
    const qty = opts.qty ?? 1
    setLines((lines) => {
      const found = lines.find((l) => l.key === key)
      if (found) return lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l))
      return [...lines, { key, itemId, qty, choice: opts.choice, extras }]
    }, true)
  },
  setQty(key: string, qty: number) {
    setLines((lines) =>
      qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(50, qty) } : l)),
    )
  },
  remove(key: string) {
    setLines((lines) => lines.filter((l) => l.key !== key))
  },
  clear() {
    setLines(() => [])
  },
  open() {
    cartStore.set((s) => ({ ...s, open: true }))
  },
  close() {
    cartStore.set((s) => ({ ...s, open: false }))
  },
}

export function totals(lines: CartLine[]) {
  let subtotal = 0
  let count = 0
  let pizzas = 0
  let alcohol = false
  for (const l of lines) {
    const item = byId.get(l.itemId)
    if (!item) continue
    subtotal += unitPrice(l) * l.qty
    count += l.qty
    if (isPizza(item)) pizzas += l.qty
    if (item.alcohol) alcohol = true
  }
  return { subtotal, count, pizzas, alcohol }
}

export const useCartLines = () => useStore(cartStore, (s) => s.lines)
export const useCartOpen = () => useStore(cartStore, (s) => s.open)
export const useCartPulse = () => useStore(cartStore, (s) => s.pulse)
export const useCartHydrated = () => useStore(cartStore, (s) => s.hydrated)
