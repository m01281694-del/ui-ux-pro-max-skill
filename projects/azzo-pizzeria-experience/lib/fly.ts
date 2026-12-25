'use client'

import { gsap } from './gsap'

/**
 * A small token (thumbnail or dot) flies from the clicked element to the cart button.
 * The target is read on every frame: the header may still be sliding into view.
 */
export function flyToCart(from: Element, image?: string) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = document.getElementById('cart-button')
  if (!target) return
  const a = from.getBoundingClientRect()
  const sx = a.left + a.width / 2
  const sy = a.top + a.height / 2
  const size = 44
  const token = document.createElement('div')
  token.setAttribute('aria-hidden', 'true')
  Object.assign(token.style, {
    position: 'fixed',
    left: `${sx - size / 2}px`,
    top: `${sy - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '999px',
    zIndex: '150',
    pointerEvents: 'none',
    background: image ? `center / cover no-repeat url("${image}")` : 'var(--color-mozza)',
    boxShadow: '0 0 0 2px var(--color-night), 0 10px 30px rgb(0 0 0 / .45), 0 0 26px rgb(243 199 102 / .55)',
  } satisfies Partial<CSSStyleDeclaration>)
  document.body.appendChild(token)
  const ex = gsap.parseEase('power2.inOut')
  const ey = gsap.parseEase('back.in(1.4)')
  const flight = { t: 0 }
  const tl = gsap.timeline({ onComplete: () => token.remove() })
  tl.fromTo(token, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.18, ease: 'back.out(3)' })
    .to(
      flight,
      {
        t: 1,
        duration: 0.75,
        ease: 'none',
        onUpdate: () => {
          const b = target.getBoundingClientRect()
          gsap.set(token, { x: (b.left + b.width / 2 - sx) * ex(flight.t), y: (b.top + b.height / 2 - sy) * ey(flight.t) })
        },
      },
      0.08,
    )
    .to(token, { scale: 0.25, opacity: 0.2, duration: 0.25, ease: 'power2.in' }, 0.62)
}
