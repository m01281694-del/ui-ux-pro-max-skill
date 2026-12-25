'use client'

import { ShoppingBag } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { cart, totals, useCartLines, useCartPulse } from '@/lib/cart'
import { gsap } from '@/lib/gsap'
import { formatPrice } from '@/lib/format'

export function CartButton({ compact = false }: { compact?: boolean }) {
  const lines = useCartLines()
  const pulse = useCartPulse()
  const { count, subtotal } = totals(lines)
  const ref = useRef<HTMLButtonElement>(null)
  const badge = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!pulse || !ref.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // bump once the flying token arrives
    gsap
      .timeline({ delay: 0.72 })
      .to(ref.current, { scale: 1.14, duration: 0.14, ease: 'power2.out' })
      .to(ref.current, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.35)' })
    if (badge.current) gsap.fromTo(badge.current, { scale: 0.4 }, { scale: 1, duration: 0.6, delay: 0.72, ease: 'back.out(3)' })
  }, [pulse])

  return (
    <button
      ref={ref}
      id="cart-button"
      type="button"
      onClick={() => cart.open()}
      className="relative inline-flex h-11 items-center gap-2 rounded-full bg-cream pl-3.5 pr-4 text-sm font-bold text-night transition-colors hover:bg-ivory"
    >
      <ShoppingBag className="size-[18px]" strokeWidth={2.1} aria-hidden="true" />
      {count ? (
        <>
          {!compact && <span className="tabular-nums">{formatPrice(subtotal)}</span>}{' '}
          <span ref={badge} className="grid min-w-5 place-items-center rounded-full bg-tomato px-1 text-[0.72rem] leading-5 text-ivory">
            {count}
          </span>
          <span className="sr-only">
            {' '}
            {count > 1 ? 'articles' : 'article'} dans le panier
          </span>
        </>
      ) : compact ? (
        <span className="sr-only">Panier vide</span>
      ) : (
        <span>
          Panier<span className="sr-only"> vide</span>
        </span>
      )}
    </button>
  )
}
