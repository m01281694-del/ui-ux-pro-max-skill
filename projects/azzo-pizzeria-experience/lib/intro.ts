'use client'

import { createStore, useStore } from './store'

/** Set once the opening title card has left the screen (or was skipped). */
export const introStore = createStore({ done: false })
export const useIntroDone = () => useStore(introStore, (s) => s.done)
export const finishIntro = () => introStore.set({ done: true })
