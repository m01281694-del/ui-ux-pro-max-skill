import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Menu, Phone, X } from 'lucide-react'
import { business, nav } from '../data/business'
import { gsap, lockScroll, prefersReduced, scrollToId, ScrollTrigger } from '../lib/motion'

export const onAnchor = (id: string) => (e: MouseEvent) => {
  e.preventDefault()
  scrollToId(id)
  history.replaceState(null, '', `#${id}`)
}

function useActiveSection() {
  const [active, setActive] = useState('accueil')
  useEffect(() => {
    // Seuils mis en cache par ScrollTrigger : rien n'est mesuré pendant le défilement.
    const marks = nav.slice(1).map((n) => ({ id: n.id, el: document.getElementById(n.id)! }))
    // L'ordre du menu n'est pas celui de la page.
    marks.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    const ts = marks.map((m, i) =>
      ScrollTrigger.create({ trigger: m.el, start: 'top 45%', end: 'max', onEnter: () => setActive(m.id), onLeaveBack: () => setActive(marks[i - 1]?.id ?? 'accueil') }),
    )
    return () => ts.forEach((t) => t.kill())
  }, [])
  return active
}

export function Header() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const active = useActiveSection()
  const panel = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const t = ScrollTrigger.create({ start: () => window.innerHeight * 0.6, end: 'max', onEnter: () => setSolid(true), onLeaveBack: () => setSolid(false) })
    return () => t.kill()
  }, [])

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const el = panel.current!
    const tl = gsap.timeline()
    if (!prefersReduced())
      tl.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.4, ease: 'power3.inOut' }).fromTo(
        el.querySelectorAll('[data-item]'),
        { yPercent: 60, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.45, stagger: 0.035, ease: 'power3.out' },
        0.12,
      )
    const button = toggle.current
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key !== 'Tab') return
      const f = [button!, ...el.querySelectorAll<HTMLElement>('a')]
      const i = f.indexOf(document.activeElement as HTMLElement)
      const to = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i === f.length - 1 ? 0 : i + 1
      e.preventDefault()
      f[to]!.focus()
    }
    const mq = window.matchMedia('(min-width: 1024px)')
    const close = () => mq.matches && setOpen(false)
    mq.addEventListener('change', close)
    window.addEventListener('keydown', key)
    return () => {
      tl.kill()
      lockScroll(false)
      window.removeEventListener('keydown', key)
      mq.removeEventListener('change', close)
      button?.focus({ preventScroll: true })
    }
  }, [open])

  const go = (id: string) => (e: MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    // Après le déverrouillage du défilement.
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(id)))
    history.replaceState(null, '', `#${id}`)
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]">
      <div className={`absolute inset-0 border-b transition-[opacity,border-color] duration-500 ${solid && !open ? 'border-dore/25 opacity-100' : 'border-transparent opacity-0'} bg-charbon`} />
      <div className={`wrap relative flex items-center justify-between transition-[height] duration-500 ${solid ? 'h-16' : 'h-20 lg:h-24 short:h-16'}`}>
        <a href="#accueil" onClick={open ? go('accueil') : onAnchor('accueil')} className="display flex min-h-11 items-center text-[1.45rem] whitespace-nowrap lg:text-[1.65rem]">
          Chez Moussa
        </a>
        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-6 text-[0.97rem] font-medium xl:gap-9">
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} onClick={onAnchor(n.id)} aria-current={active === n.id ? 'true' : undefined} className="fil-link whitespace-nowrap">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a href={business.phoneHref} className="hidden min-h-11 items-center gap-2.5 font-semibold whitespace-nowrap text-dore transition-colors hover:text-creme lg:flex">
          <Phone size={18} aria-hidden="true" /> <span className="num">{business.phoneDisplay}</span>
        </a>
        <button
          ref={toggle}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="menu-mobile"
          className="-mr-3 flex size-12 items-center justify-center lg:hidden"
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          <span className="sr-only">{open ? 'Fermer le menu' : 'Ouvrir le menu'}</span>
        </button>
      </div>
      <div id="menu-mobile" ref={panel} hidden={!open} className="fixed inset-0 -z-10 h-dvh overflow-y-auto bg-grenat lg:hidden">
        <nav aria-label="Menu mobile" className="flex min-h-full flex-col justify-between gap-8 px-5 pt-24 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <ul>
            {nav.map((n) => (
              <li key={n.id} data-item>
                <a href={`#${n.id}`} onClick={go(n.id)} className="display flex min-h-12 items-center py-2 text-[min(11vw,3.2rem)]">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <div data-item className="space-y-4">
            <p className="text-creme/85">
              {business.street}
              <br />
              {business.postalCode} {business.city}
            </p>
            <a href={business.phoneHref} className="btn btn-dore w-full">
              <Phone size={19} aria-hidden="true" /> {business.phoneDisplay}
            </a>
          </div>
        </nav>
      </div>
    </header>
  )
}
