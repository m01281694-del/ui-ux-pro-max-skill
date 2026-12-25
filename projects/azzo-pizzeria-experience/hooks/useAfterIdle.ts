'use client'

import { useEffect, useState } from 'react'

/**
 * True once `ready` is true and the browser then had an idle moment.
 * Used to start decorative work (WebGL embers) after the page has settled,
 * so it never competes with hydration or the opening animation.
 */
export function useAfterIdle(ready: boolean, timeout = 1800): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!ready || idle) return
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout })
      return () => window.cancelIdleCallback(id)
    }
    // Safari: no requestIdleCallback
    const t = window.setTimeout(() => setIdle(true), 700)
    return () => window.clearTimeout(t)
  }, [ready, idle, timeout])
  return idle
}
