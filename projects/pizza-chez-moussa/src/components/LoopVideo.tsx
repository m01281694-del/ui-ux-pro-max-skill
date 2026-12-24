import { useEffect, useRef } from 'react'
import { onVisible, prefersReduced } from '../lib/motion'

/** Vidéo muette décorative : chargée à l'approche, en pause hors écran, image fixe si le mouvement est réduit. */
export function LoopVideo({ name, className = '', loop = true, manual = false }: { name: string; className?: string; loop?: boolean; manual?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current!
    if (prefersReduced()) return
    const offLoad = onVisible(v, (near) => {
      if (near && !v.src) {
        v.src = `/video/${name}.mp4`
        v.preload = 'auto'
      }
    }, '120% 0px')
    const offPlay = onVisible(v, (vis) => {
      if (!vis) v.pause()
      else if (!manual) v.play().catch(() => {})
    })
    return () => {
      offLoad()
      offPlay()
      v.pause()
    }
  }, [name, manual])
  return <video ref={ref} poster={`/video/${name}.webp`} muted playsInline loop={loop} preload="none" aria-hidden="true" tabIndex={-1} className={className} />
}
