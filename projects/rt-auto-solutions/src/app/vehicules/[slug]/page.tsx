import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icone } from '@/components/ui/commun'
import { Actions } from '@/components/vehicles/Actions'
import { NoteExemples } from '@/components/vehicles/Carte'
import { Galerie } from '@/components/vehicles/Galerie'
import { euros, kms, nomVehicule, vehicules } from '@/data/vehicules'

export const dynamicParams = false
export const generateStaticParams = () => vehicules.map(({ slug }) => ({ slug }))
type Props = { params: Promise<{ slug: string }> }
const trouve = async (p: Props['params']) => { const { slug } = await p; return vehicules.find((v) => v.slug === slug) }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await trouve(params)
  return v ? { title: `${nomVehicule(v)} ${v.annee}${v.exemple ? ' (exemple)' : ''}`, openGraph: { images: [v.photos[0].src] } } : {}
}

export default async function Page({ params }: Props) {
  const v = await trouve(params)
  if (!v) notFound()
  const suivant = vehicules[(vehicules.indexOf(v) + 1) % vehicules.length]
  const fiche = [['Année', v.annee], ['Kilométrage', kms(v.km)], ['Énergie', v.energie], ['Boîte', v.boite], ['Puissance', v.puissance], ['Portes', v.portes], ['Couleur', v.couleur], ['Catégorie', v.type]]
  const donnees = !v.exemple && {
    '@context': 'https://schema.org', '@type': 'Car', name: nomVehicule(v), brand: v.marque, model: v.modele, vehicleModelDate: String(v.annee),
    mileageFromOdometer: { '@type': 'QuantitativeValue', value: v.km, unitCode: 'KMT' }, offers: { '@type': 'Offer', price: v.prix, priceCurrency: 'EUR' },
  }
  return (
    <div className="fiche">
      {donnees && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, '\\u003c') }} />}
      <div className="container">
        <Link href="/vehicules" className="fiche__retour"><Icone nom="arrow-left" /> Tous les véhicules</Link>
        <div className="fiche__grille">
          <Galerie photos={v.photos} exemple={v.exemple} />
          <div className="fiche__infos">
            <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />{v.type}{!v.exemple && `, ${v.disponibilite.toLowerCase()}`}</p>
            <h1 className="h2">{v.marque} <em>{v.modele}</em></h1>
            <p className="fiche__prix">{euros(v.prix)}{v.exemple && <small>Prix d’exemple</small>}</p>
            {v.exemple && <NoteExemples />}
            <Actions v={v} />
          </div>
        </div>
        <section className="fiche__bloc" aria-labelledby="carac">
          <h2 id="carac">Caractéristiques</h2>
          <dl className="fiche__specs">{fiche.map(([k, x]) => <div key={k} data-reveal><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        </section>
        <section className="fiche__bloc fiche__bloc--2">
          <div><h2>Description</h2><p>{v.description}</p></div>
          <div><h2>Équipements</h2>{v.equipements.length ? <ul>{v.equipements.map((e) => <li key={e}><Icone nom="check" />{e}</li>)}</ul> : <p>La liste des équipements apparaît ici.</p>}</div>
        </section>
      </div>
      <Link href={`/vehicules/${suivant.slug}`} className="fiche__suivant" style={{ '--fond': `url(${suivant.photos[0].src})` } as React.CSSProperties}>
        <span className="container"><small>Véhicule suivant</small><strong>{nomVehicule(suivant)} <i aria-hidden="true">→</i></strong></span>
      </Link>
    </div>
  )
}
