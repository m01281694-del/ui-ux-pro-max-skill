'use client'

import { useEffect, useState } from 'react'
import { FILM, type FilmSource } from '@/data/film'
import { chooseSource } from '@/lib/media'

/** Picks the best film file for this device (square variant on portrait screens). */
export function useFilmSource(enabled = true): { source: FilmSource | null; portrait: boolean } {
  const [state, setState] = useState<{ source: FilmSource | null; portrait: boolean }>({ source: null, portrait: false })
  useEffect(() => {
    if (!enabled) return
    let alive = true
    const portrait = window.matchMedia('(max-aspect-ratio: 4/5)').matches
    chooseSource(portrait ? FILM.square : FILM.wide, FILM.fps).then((source) => {
      if (alive) setState({ source, portrait })
    })
    return () => {
      alive = false
    }
  }, [enabled])
  return state
}
