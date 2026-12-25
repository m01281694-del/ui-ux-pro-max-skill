'use client'

import { AnimatePresence, m } from 'motion/react'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { Icone } from '@/components/ui/commun'
import type { Vehicule } from '@/data/vehicules'

export function Galerie({ photos, exemple }: { photos: Vehicule['photos']; exemple: boolean }) {
  const [i, setI] = useState(0)
  const x0 = useRef(0)
  const va = (n: number) => setI((i + n + photos.length) % photos.length)
  const p = photos[i]
  return (
    <div className="galerie" role="group" aria-label="Photos du véhicule" onKeyDown={(e) => { if (e.key === 'ArrowRight') va(1); if (e.key === 'ArrowLeft') va(-1) }}>
      <div className="galerie__vue" onTouchStart={(e) => { x0.current = e.touches[0].clientX }} onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - x0.current; if (Math.abs(dx) > 45) va(dx < 0 ? 1 : -1) }}>
        <AnimatePresence initial={false}>
          <m.div key={p.src} className="absolute inset-0" initial={{ clipPath: 'inset(0 0 0 100%)' }} animate={{ clipPath: 'inset(0 0 0 0%)' }} exit={{ opacity: 0.99 }} transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}>
            <Image src={p.src} alt={p.alt} fill preload={i === 0} sizes="(max-width: 900px) 100vw, 860px" style={{ objectFit: 'cover' }} />
          </m.div>
        </AnimatePresence>
        {/* La photo suivante se charge d'avance. */}
        <Image key={photos[(i + 1) % photos.length].src} src={photos[(i + 1) % photos.length].src} alt="" fill loading="eager" fetchPriority="low" sizes="(max-width: 900px) 100vw, 860px" style={{ objectFit: 'cover', opacity: 0, zIndex: -1 }} />
        {exemple && <span className="vcard__illus z-10">Visuel d’illustration</span>}
        <div className="galerie__nav">
          <button type="button" className="icon-btn" aria-label="Photo précédente" onClick={() => va(-1)}><Icone nom="arrow-left" /></button>
          <span aria-live="polite">{i + 1} / {photos.length}</span>
          <button type="button" className="icon-btn" aria-label="Photo suivante" onClick={() => va(1)}><Icone nom="arrow-right" /></button>
        </div>
      </div>
      <div className="galerie__vignettes">
        {photos.map((q, n) => <button key={q.src} type="button" aria-label={`Photo ${n + 1}`} aria-current={n === i} onClick={() => setI(n)}><Image src={q.src} alt="" width={240} height={160} sizes="180px" /></button>)}
      </div>
    </div>
  )
}
