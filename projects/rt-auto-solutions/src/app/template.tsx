'use client'

import { m } from 'motion/react'
import { useEffect, useState } from 'react'

let dejaVenu = false

/** Volet rouge incliné entre deux pages. Absent au premier affichage pour ne pas le retarder. */
export default function Template({ children }: { children: React.ReactNode }) {
  const [volet] = useState(() => dejaVenu)
  useEffect(() => { dejaVenu = true }, [])
  return (
    <>
      {volet && (
        <div className="volet" aria-hidden="true">
          {['#111', '#d71920'].map((c, i) => <m.span key={c} style={{ background: c, skewX: -12 }} initial={{ x: '0%' }} animate={{ x: '125%' }} transition={{ duration: 0.75, delay: 0.04 + i * 0.09, ease: [0.65, 0, 0.35, 1] }} />)}
        </div>
      )}
      {children}
    </>
  )
}
