'use client'

import { useSyncExternalStore } from 'react'

/** Minimal external store (no dependency) read with useSyncExternalStore. */
export type Store<T> = {
  get: () => T
  set: (next: T | ((s: T) => T)) => void
  subscribe: (listener: () => void) => () => void
  initial: T
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    initial,
    get: () => state,
    set(next) {
      const value = typeof next === 'function' ? (next as (s: T) => T)(state) : next
      if (Object.is(value, state)) return
      state = value
      listeners.forEach((l) => l())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** Selectors must return a primitive or a reference kept in the state (never a new object). */
export function useStore<T, S>(store: Store<T>, selector: (s: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(store.initial),
  )
}
