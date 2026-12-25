import type Lenis from 'lenis'

let lenis: Lenis | undefined
export const branche = (l?: Lenis) => { lenis = l }
export const doux = () => !matchMedia('(prefers-reduced-motion: reduce)').matches

export function allerA(cible: number | HTMLElement) {
  if (lenis) lenis.scrollTo(cible, { duration: 1.2 })
  else if (typeof cible === 'number') scrollTo({ top: cible, behavior: doux() ? 'smooth' : 'auto' })
  else cible.scrollIntoView({ behavior: doux() ? 'smooth' : 'auto' })
}
/** Fige la page derrière une fenêtre ouverte. */
export function fige(oui: boolean) {
  document.documentElement.style.overflow = oui ? 'hidden' : ''
  if (oui) lenis?.stop()
  else lenis?.start()
}
