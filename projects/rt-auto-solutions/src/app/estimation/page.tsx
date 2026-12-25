import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Formulaire } from '@/components/forms/Formulaire'
import { Icone, Titre } from '@/components/ui/commun'
import { services } from '@/data/site'

export const metadata: Metadata = { title: 'Estimer mon véhicule', description: 'Décrivez votre véhicule et joignez vos photos : RT AUTO SOLUTIONS étudie votre demande.' }

export default function Page() {
  if (!services.estimation.actif) notFound()
  return (
    <div className="bandeau bandeau--haut">
      <div className="container estim">
        <div>
          <Titre as="h1" surtitre="Estimation" clair>Votre véhicule, <em>étudié par une personne</em></Titre>
          <p className="lead mt-6 text-[#a3a3a3]">Ce site n’affiche pas de prix automatique. Vous décrivez votre véhicule, l’équipe étudie la demande et revient vers vous.</p>
          <ol className="estim__etapes">
            {(['car', 'upload', 'chat'] as const).map((n, i) => <li key={n}><Icone nom={n} /><span><strong>0{i + 1}</strong>{['Décrivez votre véhicule', 'Ajoutez jusqu’à six photos', 'Recevez une réponse personnelle'][i]}</span></li>)}
          </ol>
        </div>
        <div className="contact__form-wrap"><Formulaire type="estimation" /></div>
      </div>
    </div>
  )
}
