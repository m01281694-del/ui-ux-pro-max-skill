import type { Metadata } from 'next'
import { Titre } from '@/components/ui/commun'
import { NoteExemples } from '@/components/vehicles/Carte'
import { Catalogue } from '@/components/vehicles/Catalogue'
import { vehicules } from '@/data/vehicules'

export const metadata: Metadata = { title: 'Véhicules d’occasion', description: 'Le catalogue de véhicules d’occasion RT AUTO SOLUTIONS : recherche, filtres et tri par prix.' }

export default function Page() {
  return (
    <>
      <div className="bandeau">
        <div className="container">
          <Titre as="h1" surtitre="Catalogue" clair>Nos véhicules <em>d’occasion</em></Titre>
          {vehicules.some((v) => v.exemple) && <NoteExemples />}
        </div>
      </div>
      <section className="section section--light section--serree"><div className="container"><Catalogue /></div></section>
    </>
  )
}
