import { ArrowLeft, ArrowRight, BatteryCharging, Calendar, Car, Check, CircleGauge, Clock, Cog, CreditCard, Disc3, Fuel, Info as InfoIcone, Mail, MapPin, MessageCircle, Package, Phone, Search, Settings2, ShieldCheck, Store, Tag, Timer, Upload, Wrench, X, Zap } from 'lucide-react'
import type { CSSProperties } from 'react'
import { garanties, site } from '@/data/site'

const icones = {
  'arrow-left': ArrowLeft, 'arrow-right': ArrowRight, accessory: Settings2, battery: BatteryCharging, bolt: Zap, box: Package, brake: Disc3,
  calendar: Calendar, car: Car, card: CreditCard, chat: MessageCircle, check: Check, clock: Clock, close: X, engine: Cog, fuel: Fuel,
  gauge: CircleGauge, gear: Settings2, info: InfoIcone, mail: Mail, phone: Phone, pin: MapPin, search: Search, shield: ShieldCheck,
  speed: Timer, store: Store, tag: Tag, upload: Upload, wrench: Wrench,
}
export type NomIcone = keyof typeof icones

export function Icone({ nom, className }: { nom: NomIcone; className?: string }) {
  const I = icones[nom]
  return <I className={className} aria-hidden="true" strokeWidth={1.75} size="1em" />
}

/** Retard d'apparition d'un élément `data-reveal`. */
export const d = (delai: string) => ({ '--d': delai }) as CSSProperties

const ACompleter = ({ mot = 'À compléter' }) => <span className="todo">{mot}</span>

export function Info({ cle }: { cle: string }) {
  if (cle === 'email') return <a href={`mailto:${site.email}`}>{site.email}</a>
  if (cle === 'phone') return site.telephone ? <a href={`tel:${site.telephone.replace(/\s/g, '')}`}>{site.telephone}</a> : <ACompleter />
  if (cle === 'address') return site.adresse ? <a href={itineraire()!} target="_blank" rel="noreferrer">{site.adresse}</a> : <ACompleter />
  return site.horaires ?? <ACompleter />
}

export const itineraire = () => site.adresse && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.adresse)}`

export const Garantie = ({ cle }: { cle: keyof typeof garanties }) => garanties[cle] ?? <ACompleter mot="À préciser" />

export function Titre({ surtitre, children, id, clair, as: H = 'h2' }: { surtitre: string; children: React.ReactNode; id?: string; clair?: boolean; as?: 'h1' | 'h2' }) {
  return (
    <div>
      <p className={`eyebrow ${clair ? 'eyebrow--light' : ''}`} data-reveal><span className="eyebrow__bar" />{surtitre}</p>
      <H className="h2" id={id} data-reveal>{children}</H>
    </div>
  )
}
