'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { finishIntro } from '@/lib/intro'

const KEY = 'azzo-intro-vu'

/**
 * Opening title card, once per session: « AZZO PIZZERIA présente », then the curtain opens on the film.
 * Skipped under reduced motion. A CSS fallback removes it even if JavaScript never runs.
 */
export function Intro() {
  const ref = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const el = ref.current
    let seen = false
    try {
      seen = sessionStorage.getItem(KEY) === '1'
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* private mode */
    }
    if (!el || seen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishIntro()
      setGone(true)
      return
    }
    el.classList.add('intro-js')
    const count = el.querySelector('[data-count]')
    const counter = { v: 0 }
    const tl = gsap.timeline({
      onComplete: () => {
        setGone(true)
      },
    })
    tl.from(el.querySelectorAll('[data-line]'), { yPercent: 110, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.1)
      .to(counter, {
        v: 100,
        duration: 1.1,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (count) count.textContent = String(Math.round(counter.v)).padStart(3, '0')
        },
      }, 0.1)
      .to(el.querySelectorAll('[data-line]'), { yPercent: -110, duration: 0.6, ease: 'power3.in', stagger: 0.04 }, 1.25)
      .add(() => finishIntro(), 1.55)
      .to(el.querySelector('[data-top]'), { yPercent: -100, duration: 1.0, ease: 'expo.inOut' }, 1.5)
      .to(el.querySelector('[data-bottom]'), { yPercent: 100, duration: 1.0, ease: 'expo.inOut' }, 1.5)
      .to(el.querySelector('[data-bar]'), { scaleX: 0, duration: 0.5, ease: 'power3.in' }, 1.3)
    return () => {
      tl.kill()
    }
  }, [])

  if (gone) return null
  return (
    <div ref={ref} className="intro fixed inset-0 z-[300]" aria-hidden="true">
      <div data-top className="absolute inset-x-0 top-0 h-1/2 bg-night" />
      <div data-bottom className="absolute inset-x-0 bottom-0 h-1/2 bg-night" />
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <p className="overflow-hidden">
            <span data-line className="eyebrow block text-faint">
              AZZO PIZZERIA présente
            </span>
          </p>
          <p className="mt-4 overflow-hidden">
            <span data-line className="font-display block text-[clamp(2.2rem,6vw,4.6rem)] italic">
              Le goût de l’Italie
            </span>
          </p>
          <p className="overflow-hidden">
            <span data-line className="font-display block text-[clamp(2.2rem,6vw,4.6rem)] italic text-mozza">
              à chaque bouchée.
            </span>
          </p>
        </div>
      </div>
      <div className="absolute inset-x-6 bottom-8 flex items-end justify-between sm:inset-x-10">
        <span data-bar className="tricolor block h-[3px] w-24 origin-left rounded-full" />
        <span data-count className="font-display text-5xl tabular-nums text-cream/80">
          000
        </span>
      </div>
    </div>
  )
}
