import { useEffect, useRef } from 'react'
import { onVisible, prefersReduced, saveData } from '../lib/motion'

/**
 * Vidéo muette décorative : chargée à l'approche, en pause hors écran, image fixe si le mouvement est réduit
 * ou si les données sont économisées. Les téléphones reçoivent une version recadrée et plus légère (-m).
 */
export function LoopVideo({ name, className = '', loop = true, manual = false }: { name: string; className?: string; loop?: boolean; manual?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current!
    const file = `/video/${name}${window.matchMedia('(max-width: 767px) and (orientation: portrait)').matches ? '-m' : ''}`
    const still = prefersReduced() || saveData()
    const offPoster = onVisible(v, (near) => near && !v.poster && (v.poster = `${file}.webp`), '150% 0px')
    if (still) return offPoster
    const offLoad = onVisible(v, (near) => {
      if (near && !v.src) {
        v.preload = 'auto'
        v.src = `${file}.mp4`
      }
    }, '75% 0px')
    const offPlay = onVisible(v, (vis) => {
      if (!vis) v.pause()
      else if (!manual) v.play().catch(() => {})
    })
    return () => {
      offPoster()
      offLoad()
      offPlay()
      v.pause()
    }
  }, [name, manual])
  return <video ref={ref} muted playsInline loop={loop} preload="none" aria-hidden="true" tabIndex={-1} className={className} />
}
