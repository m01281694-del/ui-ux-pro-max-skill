/**
 * Order contract shared by the cart (client) and /api/orders (server).
 * Prices are ALWAYS recomputed from data/menu.ts: a client never sends a price.
 */
import { z } from 'zod'
import { MENU, SUPPLEMENT_PRICE, isPizza, INGREDIENTS } from '@/data/menu'
import { SITE } from '@/data/site'

const byId = new Map(MENU.map((m) => [m.id, m]))

export const PHONE_RE = /^(?:(?:\+|00)33[\s.-]?|0)[1-9](?:[\s.-]?\d{2}){4}$/

export const OrderLineSchema = z.object({
  itemId: z.string().refine((id) => byId.has(id), 'Article inconnu'),
  qty: z.number().int().min(1).max(50),
  choice: z.string().max(80).optional(),
  extras: z.array(z.string().refine((x) => INGREDIENTS.includes(x), 'Supplément inconnu')).max(8).default([]),
})

export const CustomerSchema = z.object({
  name: z.string().trim().min(2, 'Indiquez votre nom').max(80),
  phone: z.string().trim().regex(PHONE_RE, 'Numéro de téléphone français attendu'),
  address: z.string().trim().max(240).optional(),
})

export const OrderSchema = z
  .object({
    mode: z.enum(['retrait', 'livraison']),
    lines: z.array(OrderLineSchema).min(1, 'Panier vide').max(60),
    customer: CustomerSchema,
    /** « asap » ou une heure HH:MM pendant les horaires d'ouverture */
    time: z.string().regex(/^(asap|(1[7-9]|2[0-2]):[0-5]\d|23:00)$/, 'Heure entre 17h et 23h'),
    note: z.string().trim().max(500).optional(),
  })
  .superRefine((o, ctx) => {
    if (o.mode === 'livraison' && (!o.customer.address || o.customer.address.length < 6)) {
      ctx.addIssue({ code: 'custom', path: ['customer', 'address'], message: 'Adresse de livraison requise' })
    }
    for (const [i, l] of o.lines.entries()) {
      const item = byId.get(l.itemId)
      if (!item) continue
      if (item.choices && l.choice && !item.choices.options.includes(l.choice)) {
        ctx.addIssue({ code: 'custom', path: ['lines', i, 'choice'], message: 'Choix indisponible' })
      }
      if (!isPizza(item) && l.extras.length) {
        ctx.addIssue({ code: 'custom', path: ['lines', i, 'extras'], message: 'Suppléments réservés aux pizzas' })
      }
    }
    const { subtotal } = priceLines(o.lines)
    if (o.mode === 'livraison' && subtotal < SITE.delivery.minimum * 100) {
      ctx.addIssue({ code: 'custom', path: ['lines'], message: `Livraison à partir de ${SITE.delivery.minimum} €` })
    }
  })

export type Order = z.infer<typeof OrderSchema>

export function priceLines(lines: { itemId: string; qty: number; extras?: string[] }[]) {
  let subtotal = 0
  let pizzas = 0
  for (const l of lines) {
    const item = byId.get(l.itemId)
    if (!item) continue
    const unit = item.price + (isPizza(item) ? (l.extras?.length ?? 0) * SUPPLEMENT_PRICE : 0)
    subtotal += unit * l.qty
    if (isPizza(item)) pizzas += l.qty
  }
  return { subtotal, pizzas }
}
