import type { Metadata } from 'next'
import { LegalShell, Todo } from '@/components/layout/LegalShell'
import { ADDRESS_LINE, SITE } from '@/data/site'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: "Politique de confidentialité et cookies du site d'AZZO PIZZERIA.",
  alternates: { canonical: '/confidentialite' },
}

const phones = SITE.phones.map((p, i) => (
  <span key={p.tel}>
    {i > 0 && ' ou '}
    <a href={`tel:${p.tel}`}>{p.display}</a>
  </span>
))

export default function Confidentialite() {
  return (
    <LegalShell
      title="Politique de confidentialité"
      lead="Ce site présente la pizzeria et sa carte, et propose un panier pour préparer votre commande avant de nous appeler. Il ne comporte ni compte client, ni paiement en ligne, ni outil de mesure d'audience, ni publicité. Cette page explique les rares données concernées et vos droits, conformément au Règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés."
    >
      <h2>Responsable du traitement</h2>
      <p>
        AZZO PIZZERIA — <Todo k="denomination" label="nom de l'exploitant ou dénomination sociale" />, {ADDRESS_LINE}. Contact :{' '}
        <Todo k="email" label="adresse e-mail de contact" /> ou {phones}.
      </p>

      <h2>Ce qui reste sur votre appareil</h2>
      <ul>
        <li>
          <strong>Aucun cookie</strong> n’est déposé par le site lui-même.
        </li>
        <li>
          <strong>Votre panier</strong> (pizzas, boissons, quantités, choix et suppléments) est enregistré dans le stockage local de votre
          navigateur, sous le nom « azzo-panier-v1 », pour ne pas être perdu si vous rechargez la page. Il ne contient aucune donnée personnelle et
          n’est jamais envoyé à un serveur. Il reste sur votre appareil jusqu’à ce que vous vidiez le panier ou effaciez les données de ce site dans
          votre navigateur.
        </li>
        <li>
          <strong>Le carton d’ouverture</strong> n’est montré qu’une fois par visite : une simple marque « déjà vu » est conservée dans le stockage
          de session de l’onglet, effacé à sa fermeture.
        </li>
        <li>
          <strong>Les informations saisies dans « Vos infos »</strong> (prénom, téléphone, adresse de livraison, horaire, remarque) restent dans la
          mémoire de la page : elles ne sont ni enregistrées dans le navigateur, ni transmises. Elles servent uniquement à afficher le récapitulatif
          que vous nous lisez au téléphone, et disparaissent lorsque vous rechargez ou fermez la page. Le bouton « Copier le récapitulatif » place ce
          texte dans le presse-papiers de votre appareil.
        </li>
      </ul>

      <h2>Commande en ligne</h2>
      <p>
        La commande en ligne n’est pas activée : aucune commande, aucune coordonnée et aucun paiement ne sont transmis par ce site. Si ce service
        est un jour proposé, cette politique sera mise à jour avant sa mise en service.
      </p>

      <h2>Données techniques</h2>
      <ul>
        <li>
          <strong>Journaux techniques de l’hébergeur</strong> : comme pour tout site, l’hébergeur peut enregistrer l’adresse IP, la date et la page
          consultée, pour assurer la sécurité et le bon fonctionnement du service. Durée de conservation :{' '}
          <Todo label="durée fixée par l'hébergeur (souvent 12 mois maximum)" />.
        </li>
        <li>
          <strong>Polices, images et vidéo</strong> : elles sont hébergées sur ce site ; aucune requête n’est envoyée à Google Fonts ni à un service
          vidéo tiers.
        </li>
      </ul>

      <h2 id="google-maps">Carte Google Maps</h2>
      <p>
        Le plan d’accès n’est chargé <strong>que si vous cliquez</strong> sur « Afficher la carte ». Il est alors fourni par Google (Google Ireland
        Limited), qui peut collecter votre adresse IP et déposer des cookies selon sa propre politique :{' '}
        <a href="https://policies.google.com/privacy?hl=fr" target="_blank" rel="noopener noreferrer">
          policies.google.com/privacy
        </a>
        . Sans ce clic, aucun contenu Google n’est chargé. Le lien « Ouvrir l’itinéraire dans Google Maps » et le lien vers notre compte Instagram
        vous dirigent vers les sites de Google et d’Instagram, dont les politiques s’appliquent.
      </p>

      <h2>Commandes par téléphone</h2>
      <p>
        Les commandes passées par téléphone (nom, numéro, adresse de livraison) sont traitées par l’établissement uniquement pour préparer et livrer
        votre commande. <Todo label="durée de conservation de ces informations, à préciser par l'établissement" />
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité de vos données. Pour les
        exercer, contactez : <Todo k="email" label="adresse e-mail de contact" />. Si vous estimez que vos droits ne sont pas respectés, vous pouvez
        adresser une réclamation à la CNIL :{' '}
        <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">
          www.cnil.fr
        </a>
        .
      </p>

      <h2>Mise à jour</h2>
      <p>
        Cette politique pourra être modifiée si le site évolue (commande en ligne, mesure d’audience…). Un bandeau de consentement devra alors être
        ajouté si des cookies ou traceurs non essentiels sont utilisés. Dernière mise à jour : 25 décembre 2026.
      </p>
    </LegalShell>
  )
}
