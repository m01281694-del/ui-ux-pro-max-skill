import { NextResponse } from 'next/server'
import { OrderSchema, priceLines } from '@/lib/order'
import { SITE } from '@/data/site'

/**
 * Online ordering endpoint — architecture ready, service NOT active.
 *
 * Today: every order is refused with 503 so the site never pretends an order was sent;
 * the cart guides the customer to call the pizzeria.
 *
 * To activate (see README « Commande en ligne ») :
 *   1. choose where orders go (order inbox / POS / database + notification) and implement `deliver()`;
 *   2. set ORDERING_ENABLED=true (server) and NEXT_PUBLIC_ORDERING_ENABLED=true (shows the button);
 *   3. payment, if any, goes through a hosted checkout created here from the server-side total.
 */
const phone = SITE.phones[0].display

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ enabled: process.env.ORDERING_ENABLED === 'true' }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  if (process.env.ORDERING_ENABLED !== 'true') {
    return NextResponse.json(
      { ok: false, code: 'ORDERING_DISABLED', message: `La commande en ligne n’est pas activée. Commandez par téléphone au ${phone}.` },
      { status: 503, headers: { 'Retry-After': '86400', 'Cache-Control': 'no-store' } },
    )
  }

  const raw = await request.text()
  if (raw.length > 20_000) return NextResponse.json({ ok: false, code: 'TOO_LARGE' }, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ ok: false, code: 'BAD_JSON' }, { status: 400 })
  }

  const parsed = OrderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: 'INVALID', issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) },
      { status: 422 },
    )
  }

  // Prices are recomputed from the menu: the client never sends an amount.
  const { subtotal, pizzas } = priceLines(parsed.data.lines)
  const delivered = await deliver({ ...parsed.data, subtotal, pizzas })
  if (!delivered) {
    return NextResponse.json(
      { ok: false, code: 'NO_PROVIDER', message: `Commande non transmise. Appelez le ${phone}.` },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  return NextResponse.json({ ok: true, subtotal }, { status: 201 })
}

/** Where a validated order goes. No provider is configured yet, so nothing is sent. */
async function deliver(order: unknown): Promise<boolean> {
  void order
  return false
}
