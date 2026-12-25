import type { Metadata } from 'next'
import Link from 'next/link'
import { site } from '@/data/site'

export const metadata: Metadata = { title: 'Mentions légales et confidentialité' }
const Vide = () => <span className="todo">À compléter</span>

export default function Page() {
  return (
    <div className="legal">
      <div className="container">
        <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />Informations légales</p>
        <h1>Mentions légales et confidentialité</h1>
        <p className="intro">Les informations marquées « À compléter » doivent être fournies et validées par {site.nom} avant la mise en ligne définitive.</p>
        <section id="mentions" aria-labelledby="t-m">
          <h2 id="t-m">Mentions légales</h2>
          <ul>
            <li>Raison sociale et forme juridique : <Vide /></li>
            <li>Adresse du siège social : {site.adresse ?? <Vide />}</li>
            <li>SIRET : {site.siret}. Immatriculation RCS : <Vide /></li>
            <li>TVA intracommunautaire : <Vide /></li>
            <li>Directeur de la publication : <Vide /></li>
            <li>Email : <a href={`mailto:${site.email}`}>{site.email}</a>. Téléphone : {site.telephone ?? <Vide />}</li>
            <li>Hébergeur : Vercel Inc., <a href="https://vercel.com" target="_blank" rel="noreferrer">vercel.com</a>. Adresse et téléphone : <Vide /></li>
          </ul>
        </section>
        <section id="credits" aria-labelledby="t-cr">
          <h2 id="t-cr">Crédits</h2>
          <p>Photos d’illustration : Unsplash, à remplacer par des photos de l’entreprise.</p>
          <p>Voiture 3D : <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept" target="_blank" rel="noreferrer">Car Concept</a> par Eric Chadwick (Darmstadt Graphics Group), d’après un modèle de Unity Fan, licence <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noreferrer">CC BY 4.0</a>. Modifications : logos retirés, géométrie et textures allégées, matériaux et animation refaits.</p>
        </section>
        <section id="confidentialite" aria-labelledby="t-c">
          <h2 id="t-c">Politique de confidentialité</h2>
          <p>Les formulaires recueillent les informations nécessaires au traitement de votre demande (identité, coordonnées, véhicule, message, photos). Le site ne les enregistre pas : elles sont transmises à {site.nom} par e-mail.</p>
          <ul>
            <li>Responsable du traitement : <Vide /></li>
            <li>Base légale : votre consentement, donné en envoyant le formulaire.</li>
            <li>Durée de conservation : <Vide /></li>
            <li>Exercice de vos droits (accès, rectification, effacement, opposition) : écrivez à <a href={`mailto:${site.email}`}>{site.email}</a>.</li>
          </ul>
        </section>
        <section id="cookies" aria-labelledby="t-k">
          <h2 id="t-k">Gestion des cookies</h2>
          <p>Ce site n’utilise aucun cookie ni outil de mesure d’audience. Les polices et la voiture 3D sont hébergées avec le site.</p>
        </section>
        <Link className="btn btn--red back" href="/">Retour à l’accueil <span className="btn__arrow" aria-hidden="true">→</span></Link>
      </div>
    </div>
  )
}
