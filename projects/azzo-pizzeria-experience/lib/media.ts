'use client'

import type { FilmSource } from '@/data/film'

type NavConnection = { saveData?: boolean; effectiveType?: string }

/** Data saver or a slow network: never autoplay, keep the poster. */
export function constrainedNetwork(): boolean {
  const c = (navigator as Navigator & { connection?: NavConnection }).connection
  return !!c && (c.saveData === true || /(^|-)(2g|3g)$/.test(c.effectiveType ?? ''))
}

const bad = new Set<string>()
export const markBad = (src: string) => bad.add(src)

/**
 * First AV1 → HEVC → H.264 file the browser decodes smoothly and power-efficiently,
 * otherwise the last one it can decode at all.
 */
export async function chooseSource(list: readonly FilmSource[], fps: number): Promise<FilmSource | null> {
  const usable = list.filter((s) => !bad.has(s.src))
  let fallback: FilmSource | null = null
  for (const s of usable) {
    const can = document.createElement('video').canPlayType(s.type)
    if (!can) continue
    if (!('mediaCapabilities' in navigator)) return s
    try {
      const info = await navigator.mediaCapabilities.decodingInfo({
        type: 'file',
        video: {
          contentType: s.type,
          width: s.w,
          height: s.h,
          bitrate: Math.round((s.bytes * 8) / 13.4),
          framerate: fps,
        },
      })
      if (info.supported && info.powerEfficient) return s
      if (info.supported) fallback = s
    } catch {
      fallback = fallback ?? s
    }
  }
  return fallback ?? usable.at(-1) ?? null
}
