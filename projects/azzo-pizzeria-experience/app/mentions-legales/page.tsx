import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalShell, Todo } from '@/components/layout/LegalShell'
import { ADDRESS_LINE, LEGAL, OFFERS, SITE } from '@/data/site'
import { SPRITE_CREDITS, STORY_PHOTOS } from '@/data/media'

export const metadata: Metadata = {
  title: 'Mentions légales',
  description: "Mentions légales du site d'AZZO PIZZERIA, pizzeria aux Pennes-Mirabeau.",
  alternates: { canonical: '/mentions-legales' },
}

const phones = SITE.phones.map((p, i) => (
  <span key={p.tel}>
    {i > 0 && ' ou '}
    <a href={`tel:${p.tel}`}>{p.display}</a>
  </span>
))

export default function MentionsLegales() {
  const illustration = [
    ...Object.values(STORY_PHOTOS).map((p) => p.credit!),
    ...SPRITE_CREDITS.filter((c) => c.includes('Unsplash')),
  ]
  return (
    <LegalShell
      title="Mentions légales"
      lead="Conformément à l'article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l'économie numérique (LCEN), voici les informations relatives à l'éditeur et à l'hébergeur de ce site."
    >
      <h2>Éditeur du site</h2>
      <dl>
        <dt>Nom commercial</dt>
        <dd>{SITE.name}</dd>
        <dt>Exploitant / dénomination sociale</dt>
        <dd>
          <Todo k="denomination" label="nom de l'exploitant ou dénomination sociale" />
        </dd>
        <dt>Forme juridique</dt>
        <dd>
          <Todo k="forme" label="forme juridique (SAS, SARL, EI…)" />
          {LEGAL.capital ? ` au capital de ${LEGAL.capital}` : ''}
        </dd>
        <dt>Adresse de l’établissement</dt>
        <dd>{ADDRESS_LINE}</dd>
        <dt>Siège social</dt>
        <dd>
          <Todo k="siege" label="adresse du siège social, si différente de l'établissement" />
        </dd>
        <dt>SIREN</dt>
        <dd>
          <Todo k="siren" label="numéro SIREN" />
        </dd>
        <dt>SIRET</dt>
        <dd>
          <Todo k="siret" label="numéro SIRET de l'établissement" />
        </dd>
        <dt>Immatriculation</dt>
        <dd>
          <Todo k="rcs" label="RCS ou RNE, si applicable" />
        </dd>
        <dt>N° TVA intracommunautaire</dt>
        <dd>
          <Todo k="tva" label="numéro de TVA, si applicable" />
        </dd>
        <dt>Téléphone</dt>
        <dd>{phones}</dd>
        <dt>E-mail</dt>
        <dd>
          <Todo k="email" label="adresse e-mail de contact" />
        </dd>
        <dt>Directeur de la publication</dt>
        <dd>
          <Todo k="directeur" label="nom du directeur ou de la directrice de la publication" />
        </dd>
      </dl>

      <h2>Hébergeur</h2>
      <dl>
        <dt>Nom / raison sociale</dt>
        <dd>
          <Todo k="hebergeurNom" label="nom de l'hébergeur" />
        </dd>
        <dt>Adresse</dt>
        <dd>
          <Todo k="hebergeurAdresse" label="adresse de l'hébergeur" />
        </dd>
        <dt>Téléphone</dt>
        <dd>
          <Todo k="hebergeurTel" label="téléphone de l'hébergeur" />
        </dd>
      </dl>

      <h2>Propriété intellectuelle</h2>
      <p>
        L’ensemble des éléments de ce site (textes, logo, nom AZZO PIZZERIA, photographies, vidéo, mise en page) est protégé par le droit de la
        propriété intellectuelle. Toute reproduction, représentation ou diffusion, totale ou partielle, sans l’autorisation écrite de l’éditeur est
        interdite (articles L. 335-2 et suivants du Code de la propriété intellectuelle).
      </p>
      <p>
        Photographies de l’établissement et de ses pizzas (signalées « photo réelle ») : <Todo k="creditsPhotos" label="auteur des photographies" />.
      </p>
      <p>Photographies d’illustration, utilisées sous licence Unsplash et ne montrant pas AZZO PIZZERIA : {illustration.join(' ; ')}.</p>
      <p>
        Visuels générés par intelligence artificielle : le film de la page d’accueil et ses images fixes, le fond de la section « Anatomie », ainsi
        que les poivrons marinés et oignons caramélisés de l’animation. Ils sont réalisés d’après notre pizza Végétarienne et sont non contractuels.
        Les olives de l’animation sont des modèles 3D.
      </p>
      <p>Polices de caractères : Bodoni Moda et Manrope, distribuées sous licence SIL Open Font License 1.1, hébergées sur ce site.</p>

      <h2>Informations commerciales</h2>
      <p>
        Les prix affichés sur la carte sont indiqués en euros TTC. Les commandes se font uniquement par téléphone ; aucun paiement n’est réalisé sur
        ce site. Le panier sert seulement à préparer votre commande : il calcule un sous-total indicatif d’après les prix de la carte, et
        l’établissement confirme au téléphone le montant, la disponibilité et les conditions de livraison.
      </p>
      <p>
        Les offres présentées ({OFFERS.map((o) => `${o.title} : ${o.reward}${o.note ? `, ${o.note.toLowerCase().replace(/\.$/, '')}` : ''}`).join(' ; ')}) sont
        celles communiquées par l’établissement.
      </p>
      <p>{SITE.alcoholNotice}</p>

      <h2>Données personnelles</h2>
      <p>
        Voir la <Link href="/confidentialite">politique de confidentialité</Link>.
      </p>
    </LegalShell>
  )
}
