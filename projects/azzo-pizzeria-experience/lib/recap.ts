import { getItem, unitPrice, type CartLine, type Mode } from './cart'
import { formatPricePlain } from './format'
import { SITE } from '@/data/site'

export type Customer = { name: string; phone: string; address: string; time: string; note: string }

/** Plain-text recap the customer reads (or pastes) when calling the pizzeria. */
export function buildRecap(lines: CartLine[], mode: Mode, c: Customer, subtotal: number, pizzas: number): string {
  const out: string[] = []
  out.push(`Commande AZZO PIZZERIA — ${mode === 'livraison' ? 'Livraison' : 'À emporter'}`)
  out.push('')
  for (const l of lines) {
    const item = getItem(l.itemId)
    if (!item) continue
    const opts = [l.choice, ...l.extras.map((x) => `+ ${x}`)].filter(Boolean).join(', ')
    out.push(`${l.qty} × ${item.name}${opts ? ` (${opts})` : ''} — ${formatPricePlain(unitPrice(l) * l.qty)}`)
  }
  out.push('')
  out.push(`Total articles : ${formatPricePlain(subtotal)}`)
  if (mode === 'livraison') out.push('Frais et zone de livraison : à confirmer avec la pizzeria.')
  if (pizzas >= 3) out.push('Offre : 3 pizzas achetées = 1 bouteille de Coca-Cola offerte (à confirmer au téléphone).')
  out.push('')
  if (c.name) out.push(`Nom : ${c.name}`)
  if (c.phone) out.push(`Téléphone : ${c.phone}`)
  if (mode === 'livraison' && c.address) out.push(`Adresse : ${c.address}`)
  out.push(`Heure souhaitée : ${c.time === 'asap' ? 'dès que possible' : c.time.replace(':', 'h')}`)
  if (c.note) out.push(`Remarque : ${c.note}`)
  out.push('')
  out.push(`À passer par téléphone : ${SITE.phones.map((p) => p.display).join(' ou ')}`)
  return out.join('\n')
}

/** Créneaux de 15 min entre maintenant (+30 min) et 23h00, aujourd'hui. */
export function timeSlots(now = new Date()): string[] {
  const slots: string[] = []
  const start = new Date(now)
  start.setMinutes(start.getMinutes() + 30)
  const first = new Date(now)
  first.setHours(17, 0, 0, 0)
  const t = start < first ? first : start
  const m = t.getMinutes()
  t.setMinutes(m + ((15 - (m % 15)) % 15), 0, 0)
  const end = new Date(now)
  end.setHours(23, 0, 0, 0)
  while (t <= end) {
    slots.push(`${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`)
    t.setMinutes(t.getMinutes() + 15)
  }
  return slots
}
