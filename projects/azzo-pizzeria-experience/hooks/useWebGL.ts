'use client'

import { useSyncExternalStore } from 'react'

let cached: boolean | null = null

function detect(): boolean {
  if (cached !== null) return cached
  try {
    const params = new URLSearchParams(window.location.search)
    if (params.has('nowebgl')) return (cached = false)
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null
    cached = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cached = false
  }
  return cached
}

const noop = () => () => {}

/** null while unknown (server render), then true / false. */
export function useWebGL(): boolean | null {
  return useSyncExternalStore(noop, detect, () => null)
}
