'use client'

import { useRef, type ElementType, type ReactNode } from 'react'
import { gsap, SplitText, useGSAP } from '@/lib/gsap'

type Props = {
  as?: ElementType
  children: ReactNode
  className?: string
  id?: string
  /** lines (default), words or chars */
  by?: 'lines' | 'words' | 'chars'
  delay?: number
  stagger?: number
  /** reveal when scrolled into view (default) or immediately on mount */
  trigger?: 'scroll' | 'mount'
  start?: string
}

/** Masked text reveal: each line / word slides up from behind its own mask. */
export function SplitReveal({
  as: Tag = 'div',
  children,
  className,
  id,
  by = 'lines',
  delay = 0,
  stagger,
  trigger = 'scroll',
  start = 'top 86%',
}: Props) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const el = ref.current
      if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      SplitText.create(el, {
        type: by === 'chars' ? 'lines,words,chars' : by === 'words' ? 'lines,words' : 'lines',
        mask: by === 'chars' ? 'chars' : by === 'words' ? 'words' : 'lines',
        autoSplit: true,
        linesClass: 'split-line',
        onSplit(self) {
          const targets = by === 'chars' ? self.chars : by === 'words' ? self.words : self.lines
          return gsap.from(targets, {
            yPercent: 115,
            rotate: by === 'lines' ? 2.5 : 0,
            duration: by === 'chars' ? 1.1 : 1.15,
            ease: 'expo.out',
            stagger: stagger ?? (by === 'chars' ? 0.035 : by === 'words' ? 0.05 : 0.11),
            delay,
            scrollTrigger: trigger === 'scroll' ? { trigger: el, start, once: true } : undefined,
          })
        },
      })
    },
    { scope: ref },
  )
  return (
    <Tag ref={ref} id={id} className={className}>
      {children}
    </Tag>
  )
}
