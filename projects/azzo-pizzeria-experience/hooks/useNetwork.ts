'use client'

import { useSyncExternalStore } from 'react'
import { constrainedNetwork } from '@/lib/media'

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string }

function subscribe(cb: () => void) {
  const c = (navigator as Navigator & { connection?: Connection }).connection
  c?.addEventListener?.('change', cb)
  return () => c?.removeEventListener?.('change', cb)
}

/** true on data saver or a slow network; null while rendering on the server / hydrating. */
export function useConstrainedNetwork(): boolean | null {
  return useSyncExternalStore(subscribe, constrainedNetwork, () => null)
}
