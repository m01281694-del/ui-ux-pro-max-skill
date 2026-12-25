'use client'

import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Bike, Check, Copy, Info, Minus, Phone, Plus, ShoppingBag, Store, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { cart, getItem, hydrateCart, totals, unitPrice, useCartLines, useCartOpen, type Mode } from '@/lib/cart'
import { formatPrice, plural } from '@/lib/format'
import { CustomerSchema } from '@/lib/order'
import { buildRecap, timeSlots, type Customer } from '@/lib/recap'
import { ORDERING_ENABLED, SITE } from '@/data/site'
import { lockScroll, scrollToId } from '@/components/providers/SmoothScroll'
import { trapTab } from '@/lib/focus'

type Step = 'panier' | 'infos' | 'recap'
const STEPS: { id: Step; label: string }[] = [
  { id: 'panier', label: 'Panier' },
  { id: 'infos', label: 'Vos infos' },
  { id: 'recap', label: 'Récapitulatif' },
]
const MIN = SITE.delivery.minimum * 100

export function CartDrawer() {
  const open = useCartOpen()
  const lines = useCartLines()
  const { subtotal, count, pizzas, alcohol } = totals(lines)
  const [step, setStep] = useState<Step>('panier')
  const [mode, setMode] = useState<Mode>('retrait')
  // Les informations du client restent en mémoire (jamais enregistrées ni envoyées).
  const [customer, setCustomer] = useState<Customer>({ name: '', phone: '', address: '', time: 'asap', note: '' })
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({})
  const [copied, setCopied] = useState(false)
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'sent' | 'unavailable'>('idle')
  const panel = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<Element | null>(null)
  const titleId = useId()
  const slots = useMemo(() => (open ? timeSlots() : []), [open])

  useEffect(() => hydrateCart(), [])

  const close = useCallback(() => cart.close(), [])

  // Focus management, Escape, scroll lock.
  useEffect(() => {
    if (!open) return
    lastFocus.current = document.activeElement
    lockScroll(true)
    const t = window.setTimeout(() => closeBtn.current?.focus(), 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if (panel.current) trapTab(e, panel.current)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      lockScroll(false)
      ;(lastFocus.current as HTMLElement | null)?.focus?.()
    }
  }, [open, close])

  // Revenir au panier si le panier se vide (ajusté pendant le rendu, sans effet).
  const [prevCount, setPrevCount] = useState(count)
  if (count !== prevCount) {
    setPrevCount(count)
    if (!count && step !== 'panier') setStep('panier')
  }

  const belowMin = mode === 'livraison' && subtotal < MIN
  const recap = buildRecap(lines, mode, customer, subtotal, pizzas)

  const submitInfos = (e: FormEvent) => {
    e.preventDefault()
    const parsed = CustomerSchema.safeParse({
      name: customer.name,
      phone: customer.phone,
      address: mode === 'livraison' ? customer.address : undefined,
    })
    const next: typeof errors = {}
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as keyof Customer
        next[k] ??= issue.message
      }
    }
    if (mode === 'livraison' && customer.address.trim().length < 6) next.address = 'Indiquez l’adresse de livraison'
    setErrors(next)
    if (Object.keys(next).length) {
      const firstKey = Object.keys(next)[0]
      panel.current?.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus()
      return
    }
    setStep('recap')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(recap)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2400)
    } catch {
      setCopied(false)
    }
  }

  /** Online ordering (inactive in this build): only reports success if the server confirms it. */
  const send = async () => {
    setSendState('sending')
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode,
          lines: lines.map(({ itemId, qty, choice, extras }) => ({ itemId, qty, choice, extras })),
          customer: { name: customer.name, phone: customer.phone, address: mode === 'livraison' ? customer.address : undefined },
          time: customer.time,
          note: customer.note || undefined,
        }),
      })
      setSendState(res.ok ? 'sent' : 'unavailable')
    } catch {
      setSendState('unavailable')
    }
  }

  const field = (k: keyof Customer) => ({
    name: k,
    value: customer[k],
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `${titleId}-${k}-err` : undefined,
    onChange: (e: { target: { value: string } }) => {
      setCustomer((c) => ({ ...c, [k]: e.target.value }))
      if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
    },
  })

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120]" role="presentation">
          <motion.div
            className="absolute inset-0 bg-night/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={close}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="absolute inset-y-0 right-0 flex w-full max-w-[30rem] flex-col border-l border-line bg-ink shadow-2xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 32 }}
          >
            {/* en-tête */}
            <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
              <div>
                <p className="eyebrow text-faint">Préparer ma commande</p>
                <h2 id={titleId} className="font-display mt-1 text-3xl">
                  Votre commande
                </h2>
              </div>
              <button
                ref={closeBtn}
                type="button"
                onClick={close}
                className="grid size-11 place-items-center rounded-full border border-line transition-colors hover:bg-cream/10"
                aria-label="Fermer le panier"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            {/* étapes */}
            <ol className="flex gap-2 px-6 pt-4" aria-label="Étapes">
              {STEPS.map((s, i) => {
                const idx = STEPS.findIndex((x) => x.id === step)
                const state = i < idx ? 'done' : i === idx ? 'current' : 'todo'
                return (
                  <li key={s.id} className="flex-1" aria-current={state === 'current' ? 'step' : undefined}>
                    <span className={`block h-1 rounded-full ${state === 'todo' ? 'bg-cream/12' : 'bg-mozza'}`} />
                    <span className={`mt-2 block text-[0.7rem] font-bold uppercase tracking-[0.18em] ${state === 'todo' ? 'text-faint' : 'text-cream'}`}>
                      {s.label}
                    </span>
                  </li>
                )
              })}
            </ol>

            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5" data-lenis-prevent>
              {step === 'panier' && (
                <>
                  {!count ? (
                    <div className="grid place-items-center gap-5 py-16 text-center">
                      <span className="grid size-16 place-items-center rounded-full bg-cream/6">
                        <ShoppingBag className="size-7 text-faint" aria-hidden="true" />
                      </span>
                      <p className="text-muted">Votre panier est vide.</p>
                      <button
                        type="button"
                        className="btn btn-light"
                        onClick={() => {
                          close()
                          window.setTimeout(() => scrollToId('carte'), 350)
                        }}
                      >
                        Voir la carte
                      </button>
                    </div>
                  ) : (
                    <>
                      <ul className="divide-y divide-line" aria-label="Articles">
                        {lines.map((l) => {
                          const item = getItem(l.itemId)
                          if (!item) return null
                          return (
                            <li key={l.key} className="flex gap-4 py-4">
                              <div className="min-w-0 flex-1">
                                <p className="font-display text-xl leading-tight">{item.name}</p>
                                {(l.choice || l.extras.length > 0) && (
                                  <p className="mt-1 text-sm text-muted">
                                    {[l.choice, ...l.extras.map((x) => `+ ${x}`)].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                                <p className="mt-1 text-sm text-faint">{formatPrice(unitPrice(l))} l’unité</p>
                              </div>
                              <div className="flex flex-col items-end justify-between gap-2">
                                <p className="font-bold tabular-nums">{formatPrice(unitPrice(l) * l.qty)}</p>
                                <div className="flex items-center gap-1 rounded-full border border-line p-1">
                                  <button
                                    type="button"
                                    className="grid size-9 place-items-center rounded-full hover:bg-cream/10"
                                    onClick={() => cart.setQty(l.key, l.qty - 1)}
                                    aria-label={l.qty === 1 ? `Retirer ${item.name}` : `Une ${item.name} de moins`}
                                  >
                                    {l.qty === 1 ? <Trash2 className="size-4" aria-hidden="true" /> : <Minus className="size-4" aria-hidden="true" />}
                                  </button>
                                  <span className="w-6 text-center font-bold tabular-nums" aria-live="polite" aria-label={`Quantité : ${l.qty}`}>
                                    {l.qty}
                                  </span>
                                  <button
                                    type="button"
                                    className="grid size-9 place-items-center rounded-full hover:bg-cream/10"
                                    onClick={() => cart.setQty(l.key, l.qty + 1)}
                                    aria-label={`Une ${item.name} de plus`}
                                  >
                                    <Plus className="size-4" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                      <div className="flex justify-end border-t border-line pt-3">
                        <button
                          type="button"
                          onClick={() => cart.clear()}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-faint transition-colors hover:text-cream"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" /> Vider le panier
                        </button>
                      </div>

                      <fieldset className="mt-4">
                        <legend className="eyebrow mb-3 text-faint">Retrait ou livraison</legend>
                        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-cream/5 p-1.5">
                          {(
                            [
                              ['retrait', 'À emporter', Store],
                              ['livraison', 'Livraison', Bike],
                            ] as const
                          ).map(([id, label, Icon]) => (
                            <label
                              key={id}
                              className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${mode === id ? 'bg-cream text-night' : 'text-muted hover:text-cream'}`}
                            >
                              <input
                                type="radio"
                                name="mode"
                                value={id}
                                checked={mode === id}
                                onChange={() => setMode(id)}
                                className="sr-only"
                              />
                              <Icon className="size-4" aria-hidden="true" />
                              {label}
                            </label>
                          ))}
                        </div>
                        {mode === 'livraison' && (
                          <p className={`mt-3 text-sm ${belowMin ? 'text-tomato-soft' : 'text-muted'}`} role="status">
                            {belowMin
                              ? `Livraison à partir de ${SITE.delivery.minimum} € de commande : il manque ${formatPrice(MIN - subtotal)}.`
                              : `Livraison dès ${SITE.delivery.minimum} € de commande. Frais et zone de livraison à confirmer par téléphone.`}
                          </p>
                        )}
                      </fieldset>

                      <div className="mt-6 rounded-2xl border border-mozza/25 bg-mozza/[0.06] p-4 text-sm">
                        {pizzas >= 3 ? (
                          <p>
                            <span className="font-bold text-mozza">Offre :</span> 3 pizzas achetées, 1 bouteille de Coca‑Cola offerte.
                            Mentionnez-la lors de votre appel.
                          </p>
                        ) : (
                          <p>
                            <span className="font-bold text-mozza">
                              Encore {3 - pizzas} {plural(3 - pizzas, 'pizza', 'pizzas')}
                            </span>{' '}
                            et une bouteille de Coca‑Cola est offerte (3 pizzas achetées).
                          </p>
                        )}
                      </div>
                      {alcohol && <p className="mt-4 text-xs leading-relaxed text-faint">{SITE.alcoholNotice}</p>}
                    </>
                  )}
                </>
              )}

              {step === 'infos' && (
                <form id="infos-form" noValidate onSubmit={submitInfos} className="grid gap-4">
                  <p className="text-sm text-muted">
                    Ces informations restent sur votre appareil : elles servent seulement à préparer le récapitulatif à lire au téléphone.
                  </p>
                  <Field label="Nom" error={errors.name} errId={`${titleId}-name-err`}>
                    <input className="field" autoComplete="name" required {...field('name')} />
                  </Field>
                  <Field label="Téléphone" error={errors.phone} errId={`${titleId}-phone-err`}>
                    <input className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12 34 56 78" required {...field('phone')} />
                  </Field>
                  {mode === 'livraison' && (
                    <Field label="Adresse de livraison" error={errors.address} errId={`${titleId}-address-err`}>
                      <input className="field" autoComplete="street-address" required {...field('address')} />
                    </Field>
                  )}
                  <Field label={mode === 'livraison' ? 'Livraison souhaitée' : 'Retrait souhaité'}>
                    <select className="field" {...field('time')}>
                      <option value="asap">Dès que possible</option>
                      {slots.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(':', 'h')}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Remarque (facultatif)">
                    <textarea className="field min-h-24" maxLength={500} placeholder="Code d’entrée, étage…" {...field('note')} />
                  </Field>
                  <p className="text-xs text-faint">{SITE.pricesNote}</p>
                </form>
              )}

              {step === 'recap' && (
                <div className="grid gap-5">
                  <div className="rounded-2xl bg-cream/[0.04] p-5">
                    <p className="eyebrow text-faint">{mode === 'livraison' ? 'Livraison' : 'À emporter'}</p>
                    <ul className="mt-3 grid gap-1.5 text-sm">
                      {lines.map((l) => {
                        const item = getItem(l.itemId)
                        if (!item) return null
                        return (
                          <li key={l.key} className="flex justify-between gap-4">
                            <span>
                              {l.qty} × {item.name}
                              {(l.choice || l.extras.length > 0) && (
                                <span className="text-faint"> ({[l.choice, ...l.extras.map((x) => `+ ${x}`)].filter(Boolean).join(', ')})</span>
                              )}
                            </span>
                            <span className="shrink-0 tabular-nums">{formatPrice(unitPrice(l) * l.qty)}</span>
                          </li>
                        )
                      })}
                    </ul>
                    <div className="mt-4 flex justify-between border-t border-line pt-3 font-bold">
                      <span>Total articles</span>
                      <span className="tabular-nums">{formatPrice(subtotal)}</span>
                    </div>
                    {mode === 'livraison' && <p className="mt-2 text-xs text-faint">Frais et zone de livraison à confirmer par téléphone.</p>}
                    {pizzas >= 3 && <p className="mt-2 text-xs text-mozza">Offre 3 pizzas : 1 bouteille de Coca‑Cola offerte, à mentionner lors de l’appel.</p>}
                  </div>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <dt className="text-faint">Nom</dt>
                    <dd>{customer.name}</dd>
                    <dt className="text-faint">Téléphone</dt>
                    <dd>{customer.phone}</dd>
                    {mode === 'livraison' && (
                      <>
                        <dt className="text-faint">Adresse</dt>
                        <dd>{customer.address}</dd>
                      </>
                    )}
                    <dt className="text-faint">Heure</dt>
                    <dd>{customer.time === 'asap' ? 'Dès que possible' : customer.time.replace(':', 'h')}</dd>
                    {customer.note && (
                      <>
                        <dt className="text-faint">Remarque</dt>
                        <dd className="whitespace-pre-line">{customer.note}</dd>
                      </>
                    )}
                  </dl>
                  <div className="flex gap-3 rounded-2xl border border-line p-4 text-sm text-muted">
                    <Info className="mt-0.5 size-4 shrink-0 text-mozza" aria-hidden="true" />
                    <p>
                      La commande se passe par téléphone : appelez la pizzeria et lisez ce récapitulatif. Elle vous confirme la commande, le
                      délai et le montant. Aucun paiement en ligne.
                    </p>
                  </div>
                  {sendState === 'sent' && <p role="status" className="text-sm text-mozza">Commande transmise à la pizzeria.</p>}
                  {sendState === 'unavailable' && (
                    <p role="status" className="text-sm text-tomato-soft">
                      La commande en ligne n’est pas disponible : appelez-nous pour la passer.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* pied */}
            <div className="border-t border-line px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              {!ORDERING_ENABLED && step !== 'recap' && count > 0 && (
                <p className="mb-3 flex items-start gap-2 text-xs text-faint">
                  <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                  Commande en ligne pas encore activée : préparez votre panier ici, puis passez-la par téléphone.
                </p>
              )}
              {step === 'panier' && count > 0 && (
                <div className="flex items-center gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-faint">
                      {count} {plural(count, 'article', 'articles')}
                    </p>
                    <p className="font-display text-2xl tabular-nums">{formatPrice(subtotal)}</p>
                  </div>
                  <button type="button" className="btn btn-primary ml-auto" disabled={belowMin} aria-disabled={belowMin} onClick={() => setStep('infos')}>
                    Continuer
                  </button>
                </div>
              )}
              {step === 'infos' && (
                <div className="flex items-center gap-3">
                  <button type="button" className="btn btn-ghost px-4" onClick={() => setStep('panier')} aria-label="Retour au panier">
                    <ArrowLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button type="submit" form="infos-form" className="btn btn-primary flex-1">
                    Voir le récapitulatif
                  </button>
                </div>
              )}
              {step === 'recap' && (
                <div className="grid gap-2.5">
                  <a href={`tel:${SITE.phones[0].tel}`} className="btn btn-primary w-full">
                    <Phone className="size-4" aria-hidden="true" /> Appeler le {SITE.phones[0].display}
                  </a>
                  <div className="grid grid-cols-[auto_1fr_1fr] gap-2.5">
                    <button type="button" className="btn btn-ghost px-4" onClick={() => setStep('infos')} aria-label="Modifier mes informations">
                      <ArrowLeft className="size-4" aria-hidden="true" />
                    </button>
                    <a href={`tel:${SITE.phones[1].tel}`} className="btn btn-ghost px-3 text-[0.85rem]">
                      ou {SITE.phones[1].display}
                    </a>
                    <button type="button" className="btn btn-ghost px-3 text-[0.85rem]" onClick={copy}>
                      {copied ? <Check className="size-4 text-mozza" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                      {copied ? 'Copié' : 'Copier'}
                    </button>
                  </div>
                  {ORDERING_ENABLED && (
                    <button type="button" className="btn btn-light w-full" disabled={sendState === 'sending' || sendState === 'sent'} onClick={send}>
                      {sendState === 'sending' ? 'Envoi…' : 'Envoyer la commande en ligne'}
                    </button>
                  )}
                  <span className="sr-only" role="status" aria-live="polite">
                    {copied ? 'Récapitulatif copié' : ''}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

function Field({ label, error, errId, children }: { label: string; error?: string; errId?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {error && (
        <span id={errId} className="text-sm text-tomato-soft">
          {error}
        </span>
      )}
    </label>
  )
}
