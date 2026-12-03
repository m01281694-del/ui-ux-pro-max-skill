import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { Value } from "@/components/site/Todo";
import { getDb } from "@/lib/db";
import { isMailConfigured, mailConfig } from "@/lib/mail/notify";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Comment DZ AUTO traite les données personnelles transmises via le site : finalités, durée de conservation, droits.",
  alternates: { canonical: "/politique-de-confidentialite" },
};

export default async function PrivacyPage() {
  const st = await getSettings(await getDb());
  const months = st.privacy.retentionMonths;
  const contact = st.privacy.privacyContact || st.contact.email;
  const mail = isMailConfigured(mailConfig(st.notifications.email));
  return (
    <>
      <PageHero crumbs={[{ label: "Confidentialité" }]} title="Confidentialité" />
      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container prose">
          <div className="todo-block" role="note">
            <strong>Document à faire valider.</strong> Cette politique décrit le fonctionnement réel du site. Elle doit être relue
            et validée par l&apos;éditeur (et, si besoin, un conseil juridique) avant la mise en ligne définitive.
          </div>

          <h2>Responsable du traitement</h2>
          <p>
            <Value v={st.legal.companyName} todo="Dénomination sociale à compléter" /> (DZ AUTO). Contact pour toute question relative
            à vos données : <Value v={contact} todo="Adresse de contact à compléter" />
            {!contact ? (
              <>
                {" "}
                — en attendant, utilisez le <Link href="/contact">formulaire de contact</Link>.
              </>
            ) : null}
          </p>

          <h2>Données collectées</h2>
          <p>Uniquement les données que vous saisissez dans les formulaires de contact :</p>
          <ul>
            <li>nom, adresse e-mail et, si vous le souhaitez, numéro de téléphone ;</li>
            <li>votre message et, le cas échéant, le véhicule concerné ;</li>
            <li>la date de votre demande et de votre consentement.</li>
          </ul>
          <p>
            Votre adresse IP n&apos;est pas enregistrée en clair : une empreinte chiffrée temporaire est utilisée uniquement pour
            limiter les envois abusifs, puis supprimée automatiquement.
          </p>

          <h2>Finalité et base légale</h2>
          <p>
            Ces données servent exclusivement à répondre à votre demande (information sur un véhicule, prise de contact). Le
            traitement repose sur votre consentement, exprimé en cochant la case prévue, et sur les mesures précontractuelles prises à
            votre demande.
          </p>

          <h2>Destinataires</h2>
          <p>
            Les demandes sont accessibles uniquement à DZ AUTO, depuis un espace d&apos;administration protégé. Elles ne sont ni
            vendues ni cédées. Prestataires techniques : l&apos;hébergeur du site
            {st.legal.hostName ? ` (${st.legal.hostName})` : ""}
            {mail ? " et le service d'envoi d'e-mails utilisé pour notifier DZ AUTO d'une nouvelle demande" : ""}.
          </p>

          <h2>Durée de conservation</h2>
          <p>
            Les demandes sont conservées <strong>{months} mois</strong> au maximum après leur réception, puis supprimées. Vous pouvez
            demander leur suppression à tout moment.
          </p>

          <h2>Cookies et stockage local</h2>
          <p>
            Le site public n&apos;utilise aucun cookie publicitaire ni outil de mesure d&apos;audience. Un stockage de session du
            navigateur mémorise seulement que l&apos;introduction animée a déjà été vue. L&apos;espace d&apos;administration utilise
            un cookie technique de session, indispensable à la connexion sécurisée.
          </p>

          <h2>Vos droits</h2>
          <p>
            Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, d&apos;opposition, de limitation et de
            portabilité de vos données, ainsi que du droit de retirer votre consentement. Pour les exercer, contactez DZ AUTO
            {contact ? ` à l'adresse ${contact}` : " via le formulaire de contact"}. Vous pouvez également introduire une réclamation
            auprès de la CNIL (cnil.fr).
          </p>

          <h2>Sécurité</h2>
          <p>
            Les échanges avec le site sont chiffrés (HTTPS). L&apos;accès à l&apos;administration est protégé par mot de passe
            chiffré, limitation des tentatives de connexion et sessions sécurisées.
          </p>
        </div>
      </section>
    </>
  );
}
