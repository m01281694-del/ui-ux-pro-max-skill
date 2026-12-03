import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { Value } from "@/components/site/Todo";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation",
  description:
    "Conditions générales d'utilisation du site DZ AUTO : accès au site, informations sur les véhicules, formulaire de contact, responsabilité et droit applicable.",
  alternates: { canonical: "/conditions-generales-utilisation" },
  ...social("/conditions-generales-utilisation", "Conditions générales d'utilisation | DZ AUTO", "Conditions d’utilisation du site DZ AUTO : accès, informations sur les véhicules, formulaire de contact, responsabilité, droit applicable."),
};

const UPDATED = "3 décembre 2026";

export default async function TermsPage() {
  const st = await getSettings(await getDb());
  const L = st.legal;
  return (
    <>
      <PageHero crumbs={[{ label: "CGU" }]} eyebrow="Informations légales" title="Conditions d'utilisation" />
      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container prose">
          <p className="legal-updated">Dernière mise à jour : {UPDATED}</p>
          <div className="todo-block" role="note">
            <strong>Document à faire valider.</strong> Ces conditions décrivent l&apos;usage réel du site. Elles doivent être relues
            par l&apos;éditeur (et, si besoin, un conseil juridique) avant la mise en ligne définitive.
          </div>

          <h2>1. Objet</h2>
          <p>
            Les présentes conditions générales d&apos;utilisation (CGU) encadrent l&apos;accès et l&apos;utilisation du site DZ AUTO,
            édité par <Value v={L.companyName} todo="dénomination sociale à compléter" /> (nom commercial DZ AUTO), dont les
            informations complètes figurent dans les <Link href="/mentions-legales">mentions légales</Link>. Le site présente
            l&apos;activité d&apos;achat et de revente de véhicules automobiles de DZ AUTO, à Marseille et dans ses environs, et permet
            de contacter DZ AUTO. Toute utilisation du site vaut acceptation des présentes CGU.
          </p>

          <h2>2. Accès au site</h2>
          <p>
            Le site est accessible gratuitement à tout utilisateur disposant d&apos;un accès à Internet. Les frais de connexion et
            d&apos;équipement restent à sa charge. DZ AUTO s&apos;efforce d&apos;assurer un accès continu au site mais ne peut le
            garantir : il peut être interrompu, notamment pour maintenance, mise à jour ou en cas de force majeure, sans que cela
            ouvre droit à indemnité. L&apos;espace d&apos;administration est réservé aux personnes habilitées par DZ AUTO.
          </p>

          <h2>3. Informations sur les véhicules</h2>
          <p>
            Les fiches véhicules (photos, caractéristiques, kilométrage, prix, disponibilité) sont établies avec soin, à titre
            indicatif. Elles peuvent comporter des erreurs ou évoluer à tout moment, notamment lorsqu&apos;un véhicule est réservé ou
            vendu. <strong>Elles ne constituent pas une offre contractuelle</strong> : les caractéristiques, l&apos;état et le prix
            d&apos;un véhicule doivent être confirmés directement auprès de DZ AUTO.
          </p>
          <p>
            Aucune vente n&apos;est conclue en ligne. Le site ne propose ni paiement, ni réservation, ni commande : toute transaction
            fait l&apos;objet d&apos;un accord distinct entre DZ AUTO et l&apos;acheteur ou le vendeur, en dehors du site, selon les
            règles légales applicables.
          </p>
          <p>
            Les photographies d&apos;ambiance des pages d&apos;accueil et de présentation sont des photos d&apos;illustration et ne
            représentent aucun véhicule proposé à la vente.
          </p>

          <h2>4. Formulaire de contact</h2>
          <p>L&apos;utilisateur s&apos;engage à fournir des informations exactes et à utiliser le formulaire de contact de bonne foi. Sont notamment interdits :</p>
          <ul>
            <li>l&apos;envoi de messages publicitaires non sollicités, automatisés ou en masse ;</li>
            <li>l&apos;usurpation de l&apos;identité d&apos;un tiers ou l&apos;envoi de données appartenant à autrui sans son accord ;</li>
            <li>tout contenu illicite, injurieux, diffamatoire ou portant atteinte aux droits de tiers.</li>
          </ul>
          <p>
            Le site est protégé contre les envois abusifs (limitation du nombre d&apos;envois, vérifications anti-robot). DZ AUTO peut
            ne pas donner suite aux demandes qui ne respectent pas ces règles. L&apos;envoi d&apos;une demande n&apos;engage ni
            l&apos;utilisateur ni DZ AUTO à conclure une transaction.
          </p>

          <h2>5. Données personnelles</h2>
          <p>
            Les données transmises via le site sont traitées conformément à la{" "}
            <Link href="/politique-de-confidentialite">politique de confidentialité</Link>, qui détaille les finalités, les durées de
            conservation et vos droits.
          </p>

          <h2>6. Propriété intellectuelle</h2>
          <p>
            La structure du site, ses textes, son logo, son identité visuelle et les photographies des véhicules sont la propriété de
            DZ AUTO ou utilisés avec l&apos;autorisation de leurs auteurs. Les photos d&apos;illustration proviennent de la banque
            d&apos;images Pexels, sous licence Pexels (crédits dans les mentions légales). Toute reproduction, représentation ou
            extraction, totale ou partielle, sans autorisation écrite préalable est interdite.
          </p>

          <h2>7. Responsabilité</h2>
          <p>
            DZ AUTO met en œuvre les moyens raisonnables pour assurer l&apos;exactitude des informations et la sécurité du site. Sa
            responsabilité ne saurait être engagée en cas d&apos;interruption du site, de difficultés techniques indépendantes de sa
            volonté, d&apos;intrusion malveillante d&apos;un tiers, ou d&apos;une utilisation du site non conforme aux présentes CGU.
            L&apos;utilisateur est responsable de la protection de son propre matériel contre les virus et logiciels malveillants.
          </p>

          <h2>8. Liens externes</h2>
          <p>
            Le site peut contenir des liens vers des services tiers (messagerie, réseaux sociaux, sites de l&apos;administration).
            DZ AUTO n&apos;exerce aucun contrôle sur ces sites et n&apos;est pas responsable de leur contenu ni de leurs pratiques en
            matière de données personnelles.
          </p>

          <h2>9. Modification des CGU</h2>
          <p>
            DZ AUTO peut modifier les présentes CGU à tout moment, notamment pour tenir compte d&apos;une évolution du site ou de la
            réglementation. La version applicable est celle en ligne au moment de la consultation ; sa date figure en haut de page.
          </p>

          <h2>10. Droit applicable, litiges et médiation</h2>
          <p>
            Les présentes CGU sont soumises au droit français. En cas de difficulté, l&apos;utilisateur est invité à contacter DZ AUTO
            afin de rechercher une solution amiable.
          </p>
          <p>
            Conformément aux articles L.611-1 et suivants du Code de la consommation, le consommateur peut recourir gratuitement à un
            médiateur de la consommation en vue de la résolution amiable d&apos;un litige :{" "}
            {L.mediator ? <span style={{ whiteSpace: "pre-line" }}>{L.mediator}</span> : <Value v="" todo="médiateur de la consommation à compléter" />}.
          </p>
          <p>
            À défaut de résolution amiable, le litige sera porté devant les juridictions françaises compétentes, dans les conditions
            prévues par la loi (le consommateur pouvant saisir, à son choix, la juridiction du lieu où il demeurait au moment de la
            conclusion du contrat ou de la survenance du fait dommageable).
          </p>

          <h2>11. Contact</h2>
          <p>
            Pour toute question relative aux présentes CGU : <Link href="/contact">formulaire de contact</Link>
            {st.contact.email ? ` ou ${st.contact.email}` : ""}.
          </p>
        </div>
      </section>
    </>
  );
}
