const whole = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const cents = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 })

/** 1200 → « 12 € » ; 350 → « 3,50 € » */
export function formatPrice(c: number): string {
  return c % 100 === 0 ? whole.format(c / 100) : cents.format(c / 100)
}

/** Même chose avec des espaces normales (pour un texte copié). */
export function formatPricePlain(c: number): string {
  return formatPrice(c).replace(/\u202f|\u00a0/g, ' ')
}

export const plural = (n: number, one: string, many: string) => (n > 1 ? many : one)
