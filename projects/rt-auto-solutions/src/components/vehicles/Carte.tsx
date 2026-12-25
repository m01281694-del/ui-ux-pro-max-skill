import Image from 'next/image'
import Link from 'next/link'
import { Icone } from '@/components/ui/commun'
import { euros, kms, nomVehicule, type Vehicule } from '@/data/vehicules'

export function Carte({ v }: { v: Vehicule }) {
  return (
    <article className="vcard">
      <Link href={`/vehicules/${v.slug}`} className="vcard__lien" aria-label={`Voir ${nomVehicule(v)}`}>
        <div className="vcard__media">
          <Image src={v.photos[0].src} alt={v.photos[0].alt} width={v.photos[0].w} height={v.photos[0].h} sizes="(max-width: 700px) 90vw, 420px" />
          {v.exemple ? <><span className="badge badge--demo">Exemple de présentation</span><span className="vcard__illus">Visuel d’illustration</span></> : <span className="badge badge--demo">{v.disponibilite}</span>}
        </div>
        <div className="vcard__body">
          <p className="vcard__type">{v.type}</p>
          <h3 className="vcard__title">{nomVehicule(v)}</h3>
          <ul className="vcard__specs">
            <li><Icone nom="calendar" />{v.annee}</li>
            <li><Icone nom="gauge" />{kms(v.km)}</li>
            <li><Icone nom="fuel" />{v.energie}</li>
            <li><Icone nom="gear" />{v.boite}</li>
          </ul>
          <div className="vcard__price"><strong>{euros(v.prix)}</strong>{v.exemple && <small>Prix d’exemple</small>}</div>
          <span className="vcard__voir">Voir le véhicule <span aria-hidden="true">→</span></span>
        </div>
      </Link>
    </article>
  )
}
export const NoteExemples = () => (
  <p className="demo-note"><Icone nom="info" /><span>Ces fiches sont des <strong>exemples de présentation</strong> : aucun de ces véhicules n’est à vendre.</span></p>
)
