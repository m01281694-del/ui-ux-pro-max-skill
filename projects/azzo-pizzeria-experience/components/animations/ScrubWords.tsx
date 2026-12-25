'use client'

import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

/** Words light up one after the other as the paragraph crosses the viewport. */
export function ScrubWords({ text, className = '', accent = [] }: { text: string; className?: string; accent?: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const words = ref.current!.querySelectorAll('[data-w]')
      gsap.fromTo(
        words,
        { opacity: 0.45 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 62%', scrub: 0.6 },
        },
      )
    },
    { scope: ref },
  )
  const parts = text.split(' ')
  return (
    <p ref={ref} className={className}>
      {parts.map((w, i) => {
        const clean = w.replace(/[.,;:!?…]/g, '')
        const isAccent = accent.includes(clean)
        return (
          <span key={i}>
            <span data-w className={isAccent ? 'italic text-mozza' : undefined}>
              {w}
            </span>
            {i < parts.length - 1 ? ' ' : ''}
          </span>
        )
      })}
    </p>
  )
}
