import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { menu } from '../data/menu'
import { gsap, prefersReduced, scrollToId, ScrollTrigger } from '../lib/motion'
import { onAnchor } from './Header'
import { MenuCategory } from './MenuCategory'
import { PhotoMorph } from './PhotoMorph'

export function MenuSection() {
  const [current, setCurrent] = useState(menu[0]!.id)
  const [preview, setPreview] = useState<string>()
  const root = useRef<HTMLElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  const category = menu.find((c) => c.id === current)!

  const select = (id: string) => {
    if (id === current) return
    setCurrent(id)
    setPreview(undefined)
  }

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const list = root.current!.querySelector<HTMLElement>('.menu-body')!
    // Si l'on est déjà loin dans la liste, on revient au début de la nouvelle catégorie.
    if (list.getBoundingClientRect().top < 0) scrollToId('carte-liste', true)
    const strip = tabs.current!
    const tab = strip.querySelector<HTMLElement>('[aria-selected="true"]')!
    strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: prefersReduced() ? 'auto' : 'smooth' })
    let tw: gsap.core.Tween | undefined
    if (!prefersReduced())
      tw = gsap.fromTo(
        root.current!.querySelectorAll('[role=tabpanel]:not([hidden]) [data-card]'),
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: { each: 0.035, amount: 0.45 }, clearProps: 'transform,opacity' },
      )
    // Les repères des sections suivantes sont recalculés après la transition, jamais pendant.
    const later = window.setTimeout(() => ScrollTrigger.refresh(true), 750)
    return () => {
      window.clearTimeout(later)
      tw?.progress(1)
    }
  }, [current])

  const onKey = (e: KeyboardEvent) => {
    const i = menu.findIndex((c) => c.id === current)
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: menu.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = menu[(to + menu.length) % menu.length]!
    select(next.id)
    document.getElementById(`tab-${next.id}`)?.focus({ preventScroll: true })
  }

  return (
    <section ref={root} id="carte" aria-labelledby="carte-title" className="on-light bg-creme text-bordeaux">
      <div className="wrap pt-24 pb-24 lg:pt-36 lg:pb-40">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="carte-title" className="h-section" data-reveal>
            La carte
          </h2>
          <p className="max-w-[36ch] text-lg lg:pb-3" data-reveal>
            Sur place ou à emporter. Vous choisissez, on s’occupe du feu.
          </p>
        </div>

        <div id="carte-liste" className="menu-body mt-8 scroll-mt-16 lg:mt-14">
          <div className="sticky top-16 z-20 -mx-5 border-b border-bordeaux/15 bg-creme lg:mx-0">
            <div ref={tabs} className="tabs relative flex gap-1.5 overflow-x-auto px-5 py-3 lg:px-0">
              <div role="tablist" aria-label="Catégories de la carte" onKeyDown={onKey} className="flex flex-none gap-1.5">
              {menu.map((c) => (
                <button key={c.id} id={`tab-${c.id}`} role="tab" type="button" aria-selected={c.id === current} aria-controls={`panel-${c.id}`} tabIndex={c.id === current ? 0 : -1} onClick={() => select(c.id)} className="tab">
                  {c.label}
                </button>
              ))}
              </div>
              <a href="#formules" onClick={onAnchor('formules')} className="tab flex items-center gap-2 lg:ml-auto">
                Formules <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-36">
                <PhotoMorph name={preview ?? category.photo} alt={category.photoAlt} className="aspect-16/10 lg:aspect-auto lg:h-[min(70svh,40rem)]" />
                <p className="mt-3 text-[0.9rem] text-bordeaux/75">Photo d’illustration</p>
              </div>
            </div>
            <div className="min-h-[60svh] lg:col-span-8">
              {menu.map((c) => (
                <MenuCategory key={c.id} category={c} active={c.id === current} onPreview={setPreview} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
