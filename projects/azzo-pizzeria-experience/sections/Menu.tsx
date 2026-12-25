'use client'

import Image from 'next/image'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Check, Plus, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { CATEGORIES, INGREDIENTS, MENU, QUICK_FILTERS, SUPPLEMENT_PRICE, isPizza, type CategoryId, type MenuItem } from '@/data/menu'
import { REAL } from '@/data/media'
import { SITE } from '@/data/site'
import { cart } from '@/lib/cart'
import { flyToCart } from '@/lib/fly'
import { formatPrice } from '@/lib/format'
import { countFor, matches, menuStore, useMenuFilter } from '@/lib/menuFilter'
import { lockScroll } from '@/components/providers/SmoothScroll'
import { SplitReveal } from '@/components/animations/SplitReveal'
import { useReducedMotion } from '@/hooks/useMediaQuery'
import { trapTab } from '@/lib/focus'

export function Menu() {
  const { category, ingredient, query, flash } = useMenuFilter()
  const reduce = useReducedMotion()
  const [customizing, setCustomizing] = useState<MenuItem | null>(null)
  const closeCustomize = useCallback(() => setCustomizing(null), [])
  const listRef = useRef<HTMLDivElement>(null)
  const pizzaTab = category === 'tomate' || category === 'creme'

  const items = useMemo(
    () => MENU.filter((m) => m.category === category && (!pizzaTab || matches(m, ingredient, query))),
    [category, ingredient, query, pizzaTab],
  )
  const other = category === 'tomate' ? 'creme' : 'tomate'
  const otherCount = pizzaTab ? countFor(other, ingredient, query) : 0

  // highlight when the anatomy scene sends a filter
  useEffect(() => {
    if (!flash || !listRef.current || reduce) return
    listRef.current.animate([{ opacity: 0.2, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], {
      duration: 700,
      easing: 'cubic-bezier(.16,1,.3,1)',
    })
  }, [flash, reduce])

  const setCategory = (c: CategoryId) => menuStore.set((s) => ({ ...s, category: c }))
  const setIngredient = (i: string | null) => menuStore.set((s) => ({ ...s, ingredient: s.ingredient === i ? null : i }))
  const setQuery = (q: string) => menuStore.set((s) => ({ ...s, query: q }))
  const reset = () => menuStore.set((s) => ({ ...s, ingredient: null, query: '' }))

  return (
    <section id="carte" aria-labelledby="carte-titre" className="relative bg-night py-28 sm:py-36">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="eyebrow flex items-center gap-3 text-mozza">
              <span className="h-px w-8 bg-mozza" /> La carte
            </p>
            <SplitReveal as="h2" id="carte-titre" className="font-display mt-5 text-[clamp(3.4rem,10vw,10rem)] leading-[0.85] tracking-[-0.03em]">
              Choisissez <em className="text-mozza">la vôtre.</em>
            </SplitReveal>
          </div>
          <p className="max-w-sm text-muted">
            {SITE.everyPizza} {SITE.supplement}
          </p>
        </div>

        {/* catégories */}
        <div className="menu-tabs sticky z-30 -mx-5 mt-14 border-y border-line bg-night/88 px-5 py-3 backdrop-blur-xl sm:-mx-8 sm:px-8">
          <div role="tablist" aria-label="Catégories" className="scroll-fade flex gap-1 overflow-x-auto [scrollbar-width:none]">
            <LayoutGroup id="tabs">
              {CATEGORIES.map((c) => {
                const n = c.id === 'tomate' || c.id === 'creme' ? countFor(c.id, ingredient, query) : MENU.filter((m) => m.category === c.id).length
                const active = c.id === category
                return (
                  <button
                    key={c.id}
                    role="tab"
                    aria-selected={active}
                    aria-controls="carte-liste"
                    id={`tab-${c.id}`}
                    onClick={() => setCategory(c.id)}
                    className={`relative flex h-12 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors ${active ? 'text-night' : 'text-muted hover:text-cream'}`}
                  >
                    {active && (
                      <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-cream" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                    )}
                    <span className="relative">{c.label}</span>
                    <span className={`relative rounded-full px-1.5 text-[0.7rem] tabular-nums ${active ? 'bg-night/10' : 'bg-cream/10'}`}>{n}</span>
                  </button>
                )
              })}
            </LayoutGroup>
          </div>
        </div>

        {pizzaTab && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-center">
            <label className="relative block">
              <span className="sr-only">Rechercher une pizza ou un ingrédient</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Chèvre, saumon, chorizo…"
                className="field rounded-full pl-11"
              />
            </label>
            <div className="scroll-fade flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" role="group" aria-label="Filtrer par ingrédient">
              <SlidersHorizontal className="size-4 shrink-0 text-faint" aria-hidden="true" />
              {QUICK_FILTERS.map((f) => {
                const on = ingredient === f
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setIngredient(f)}
                    className={`h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${on ? 'border-mozza bg-mozza text-night' : 'border-line text-muted hover:border-cream/40 hover:text-cream'}`}
                  >
                    {f}
                  </button>
                )
              })}
              {ingredient && !QUICK_FILTERS.includes(ingredient as (typeof QUICK_FILTERS)[number]) && (
                <button type="button" aria-pressed="true" onClick={() => setIngredient(ingredient)} className="h-10 shrink-0 rounded-full border border-mozza bg-mozza px-4 text-sm font-semibold text-night">
                  {ingredient}
                </button>
              )}
            </div>
          </div>
        )}

        <div id="carte-liste" role="tabpanel" aria-labelledby={`tab-${category}`} ref={listRef} className="mt-10">
          {pizzaTab && (ingredient || query) && (
            <p className="mb-6 flex flex-wrap items-center gap-3 text-sm text-muted" role="status">
              <span>
                {items.length} pizza{items.length > 1 ? 's' : ''} {category === 'tomate' ? 'base tomate' : 'base crème'}
                {ingredient ? ` avec « ${ingredient} »` : ''}
                {query ? ` pour « ${query} »` : ''}
              </span>
              {otherCount > 0 && (
                <button type="button" onClick={() => setCategory(other)} className="font-bold text-mozza underline-offset-4 hover:underline">
                  + {otherCount} en {other === 'tomate' ? 'base tomate' : 'base crème'}
                </button>
              )}
              <button type="button" onClick={reset} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-xs font-bold hover:border-cream/40">
                <X className="size-3" aria-hidden="true" /> Effacer
              </button>
            </p>
          )}

          {items.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line p-10 text-center text-muted">
              Aucune pizza ne correspond dans cette catégorie.
              {otherCount > 0 && (
                <>
                  {' '}
                  <button type="button" className="font-bold text-mozza underline underline-offset-4" onClick={() => setCategory(other)}>
                    Voir {otherCount} pizza{otherCount > 1 ? 's' : ''} {other === 'tomate' ? 'base tomate' : 'base crème'}
                  </button>
                </>
              )}
            </div>
          ) : (
            <motion.ul layout={!reduce} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {items.map((item) => (
                  <motion.li
                    key={item.id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className={item.special ? 'sm:col-span-2 xl:col-span-1' : item.id === 'tomate-vegetarienne' ? 'sm:row-span-2' : ''}
                  >
                    <ItemCard item={item} onCustomize={() => setCustomizing(item)} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}

          <div className="mt-10 grid gap-2 text-sm text-faint">
            <p>{SITE.pricesNote}</p>
            {category === 'boissons' && <p>{SITE.alcoholNotice}</p>}
          </div>
        </div>
      </div>

      <CustomizeDialog item={customizing} onClose={closeCustomize} />
    </section>
  )
}

function ItemCard({ item, onCustomize }: { item: MenuItem; onCustomize: () => void }) {
  const [choosing, setChoosing] = useState(false)
  const [added, setAdded] = useState(false)
  const pizza = isPizza(item)
  const vege = item.id === 'tomate-vegetarienne'

  const add = (el: Element, choice?: string) => {
    cart.add(item.id, { choice })
    flyToCart(el, vege ? REAL.vegetarienne!.src : undefined)
    setAdded(true)
    setChoosing(false)
    window.setTimeout(() => setAdded(false), 1400)
  }

  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-[1.6rem] border p-6 transition-[border-color,background-color,transform] duration-500 hover:-translate-y-1 ${
        item.special
          ? 'border-mozza/40 bg-[radial-gradient(120%_100%_at_100%_0%,rgb(243_199_102/0.16),transparent_60%)]'
          : 'border-line bg-cream/[0.025] hover:border-cream/25 hover:bg-cream/[0.045]'
      }`}
    >
      <span className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-tomato/0 blur-3xl transition-colors duration-700 group-hover:bg-tomato/15" />
      {vege && (
        <div className="relative -mx-6 -mt-6 mb-5 aspect-[4/3] overflow-hidden">
          <Image src={REAL.vegetarienne!.src} alt={REAL.vegetarienne!.alt} fill sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
          <span className="badge absolute left-3 top-3">Photo réelle · AZZO</span>
        </div>
      )}
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          {item.special && (
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-mozza px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-night">
              <Sparkles className="size-3" aria-hidden="true" /> Chaque mois
            </span>
          )}
          <h3 className="font-display text-[1.75rem] leading-[1.02]">{item.name}</h3>
        </div>
        <p className="font-display shrink-0 text-[1.75rem] leading-none text-mozza tabular-nums">{formatPrice(item.price)}</p>
      </div>
      {item.description && <p className="relative mt-3 text-[0.95rem] leading-relaxed text-muted">{item.description}</p>}
      {item.choices?.note && <p className="relative mt-1 text-xs text-faint">{item.choices.note}</p>}

      <div className="relative mt-auto pt-6">
        <AnimatePresence mode="wait" initial={false}>
          {choosing && item.choices ? (
            <motion.div key="choices" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-faint">{item.choices.label}</p>
              <div className="flex flex-wrap gap-2">
                {item.choices.options.map((o) => (
                  <button key={o} type="button" onClick={(e) => add(e.currentTarget, o)} className="h-10 rounded-full border border-line px-3.5 text-sm font-semibold hover:border-mozza hover:text-mozza">
                    {o}
                  </button>
                ))}
                <button type="button" onClick={() => setChoosing(false)} className="grid size-10 place-items-center rounded-full text-faint hover:text-cream" aria-label="Annuler">
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="actions" className="flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <button
                type="button"
                onClick={(e) => (item.choices ? setChoosing(true) : add(e.currentTarget))}
                className={`btn h-11 ${added ? 'bg-mozza text-night' : 'btn-light'}`}
                aria-label={`Ajouter ${item.name} au panier, ${formatPrice(item.price)}`}
                data-cursor="Ajouter"
              >
                {added ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                {added ? 'Ajoutée' : 'Ajouter'}
              </button>
              {pizza && !item.special && (
                <button type="button" onClick={onCustomize} className="btn btn-ghost h-11 px-4 text-[0.85rem]">
                  Personnaliser
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </article>
  )
}

function CustomizeDialog({ item, onClose }: { item: MenuItem | null; onClose: () => void }) {
  // keyed by item: every opening starts with no extra ingredient
  return <AnimatePresence>{item && <CustomizePanel key={item.id} item={item} onClose={onClose} />}</AnimatePresence>
}

function CustomizePanel({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const [extras, setExtras] = useState<string[]>([])
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    lockScroll(true)
    const prev = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('input')?.focus(), 50)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (panel.current) trapTab(e, panel.current)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      lockScroll(false)
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])

  const options = useMemo(() => INGREDIENTS.filter((i) => !item.ingredients.some((x) => x.toLowerCase() === i.toLowerCase())), [item])
  const total = item.price + extras.length * SUPPLEMENT_PRICE

  return (
    <div className="fixed inset-0 z-[130] grid place-items-end sm:place-items-center">
      <motion.div className="absolute inset-0 bg-night/75 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[88svh] w-full max-w-xl flex-col rounded-t-[2rem] border border-line bg-ink sm:rounded-[2rem]"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      >
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div>
            <p className="eyebrow text-faint">Personnaliser</p>
            <h3 id={titleId} className="font-display mt-1 text-3xl">
              {item.name}
            </h3>
            <p className="mt-1 text-sm text-muted">{item.description}</p>
          </div>
          <button type="button" onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full border border-line hover:bg-cream/10" aria-label="Fermer">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <fieldset className="flex-1 overflow-y-auto overscroll-contain px-6" data-lenis-prevent>
          <legend className="mb-3 text-sm text-muted">Ajouter des ingrédients : {formatPrice(SUPPLEMENT_PRICE)} chacun (8 au maximum).</legend>
          <div className="grid grid-cols-2 gap-2 pb-4">
            {options.map((o) => {
              const on = extras.includes(o)
              return (
                <label key={o} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 text-sm transition-colors ${on ? 'border-mozza bg-mozza/10 text-cream' : 'border-line text-muted hover:border-cream/30'}`}>
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--color-mozza)]"
                    checked={on}
                    disabled={!on && extras.length >= 8}
                    onChange={() => setExtras((x) => (on ? x.filter((y) => y !== o) : [...x, o]))}
                  />
                  {o}
                </label>
              )
            })}
          </div>
        </fieldset>
        <div className="flex items-center gap-4 border-t border-line p-6">
          <p className="font-display text-3xl tabular-nums">{formatPrice(total)}</p>
          <button
            type="button"
            className="btn btn-primary ml-auto"
            onClick={(e) => {
              cart.add(item.id, { extras })
              flyToCart(e.currentTarget)
              onClose()
            }}
          >
            <Plus className="size-4" aria-hidden="true" /> Ajouter au panier
          </button>
        </div>
      </motion.div>
    </div>
  )
}
