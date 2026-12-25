'use client'

import { AnimatePresence, motion } from 'motion/react'
import { Menu, Phone, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { CartButton } from '@/components/cart/CartButton'
import { Wordmark } from '@/components/ui/Icons'
import { lockScroll } from '@/components/providers/SmoothScroll'
import { ScrollTrigger } from '@/lib/gsap'
import { SITE } from '@/data/site'
import { NAV } from '@/data/nav'
import { useCartLines } from '@/lib/cart'

export function Header() {
  const [solid, setSolid] = useState(false)
  const [scrollHidden, setScrollHidden] = useState(false)
  const [menu, setMenu] = useState(false)
  // once something is in the cart, the header (cart + phone) stays within reach
  const hasItems = useCartLines().length > 0
  const hidden = scrollHidden && !hasItems && !menu
  const menuBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll()
        setSolid(y > 40)
        setScrollHidden(y > window.innerHeight * 0.9 && self.direction === 1)
      },
    })
    return () => st.kill()
  }, [])

  // sticky bars (menu categories) sit right under the header, or at the very top when it hides
  useEffect(() => {
    document.documentElement.dataset.header = hidden ? 'hidden' : 'shown'
  }, [hidden])

  useEffect(() => {
    if (!menu) return
    const btn = menuBtn.current
    lockScroll(true)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      document.removeEventListener('keydown', onKey)
      btn?.focus()
    }
  }, [menu])

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[90] transition-[transform,background-color,border-color] duration-500 ease-[var(--ease-out-expo)] ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        } ${solid ? 'border-b border-line bg-night/72 backdrop-blur-xl' : 'border-b border-transparent bg-transparent'}`}
      >
        <div className="mx-auto flex h-[4.5rem] max-w-[1600px] items-center gap-6 px-5 sm:px-8">
          <a href="#top" className="shrink-0" aria-label="AZZO PIZZERIA, retour en haut">
            <Wordmark />
          </a>
          <nav aria-label="Navigation principale" className="ml-auto hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((n) => (
                <li key={n.id}>
                  <a
                    href={`#${n.id}`}
                    className="group relative inline-flex h-11 items-center px-3.5 text-[0.82rem] font-semibold tracking-wide text-muted transition-colors hover:text-cream"
                  >
                    {n.label}
                    <span className="absolute inset-x-3.5 bottom-2.5 h-px origin-left scale-x-0 bg-mozza transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-4">
            <a
              href={`tel:${SITE.phones[0].tel}`}
              className="hidden h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold transition-colors hover:border-cream/50 md:inline-flex"
            >
              <Phone className="size-4 text-mozza" aria-hidden="true" />
              {SITE.phones[0].display}
            </a>
            <CartButton />
            <button
              ref={menuBtn}
              type="button"
              className="grid size-11 place-items-center rounded-full border border-line lg:hidden"
              aria-expanded={menu}
              aria-controls="menu-mobile"
              aria-label={menu ? 'Fermer le menu' : 'Ouvrir le menu'}
              onClick={() => setMenu((m) => !m)}
            >
              {menu ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            id="menu-mobile"
            className="fixed inset-0 z-[85] flex flex-col bg-night px-6 pb-10 pt-28 lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: [0.87, 0, 0.13, 1] }}
          >
            <nav aria-label="Navigation mobile">
              <ul className="grid gap-1">
                {NAV.map((n, i) => (
                  <motion.li
                    key={n.id}
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.18 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <a
                      href={`#${n.id}`}
                      onClick={() => setMenu(false)}
                      className="font-display flex items-baseline gap-4 py-2 text-[clamp(2.4rem,11vw,3.6rem)] leading-none"
                    >
                      <span className="font-sans text-xs font-bold text-faint">0{i + 1}</span>
                      {n.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto grid gap-3">
              {SITE.phones.map((p) => (
                <a key={p.tel} href={`tel:${p.tel}`} className="btn btn-ghost justify-start">
                  <Phone className="size-4 text-mozza" aria-hidden="true" /> {p.display}
                </a>
              ))}
              <p className="text-sm text-faint">
                Ouvert {SITE.hours.days} · {SITE.hours.label}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
