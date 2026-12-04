import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { AnalyticsOptOut } from "@/components/site/AnalyticsOptOut";
import { PageHero } from "@/components/site/PageHero";
import { Value } from "@/components/site/Todo";
import { getDb } from "@/lib/db";
import { umamiConfig } from "@/lib/integrations/analytics";
import { activeProcessors } from "@/lib/integrations/processors";
import { turnstileSiteKey } from "@/lib/integrations/turnstile";
import { formatAddress, hasAddress, getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description:
    "Données personnelles et ZD AUTO : données collectées via le site, finalités, bases légales, durées de conservation, prestataires, cookies et vos droits RGPD.",
  alternates: { canonical: "/politique-de-confidentialite" },
  ...social("/politique-de-confidentialite", "Politique de confidentialité | ZD AUTO", "Données personnelles et ZD AUTO : données collectées, finalités, durées de conservation, prestataires, cookies et vos droits RGPD."),
};

const UPDATED = "3 décembre 2026";

export default async function PrivacyPage() {
  const st = await getSettings(await getDb());
  const L = st.legal;
  const months = st.privacy.retentionMonths;
  const contact = st.privacy.privacyContact || st.contact.email;
  const processors = activeProcessors(st);
  const analytics = Boolean(umamiConfig());
  const captcha = Boolean(turnstileSiteKey());
  const outsideEu = processors.some((p) => p.outsideEu);

  return (
    <>
      <PageHero crumbs={[{ label: "Confidentialité" }]} eyebrow="Données personnelles" title="Confidentialité" />
      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container prose">
          <p className="legal-updated">Dernière mise à jour : {UPDATED}</p>
          <div className="todo-block" role="note">
            <strong>Document à faire valider.</strong> Cette politique décrit le fonctionnement réel du site, tel qu&apos;il est
            configuré. Elle doit être relue et validée par l&apos;éditeur (et, si besoin, un conseil juridique) avant la mise en
            ligne définitive.
          </div>

          <p>
            ZD AUTO attache une grande importance à la protection de vos données personnelles. Cette politique explique quelles
            données sont traitées lorsque vous utilisez ce site, pourquoi, combien de temps et quels sont vos droits, conformément au
            Règlement général sur la protection des données (RGPD, règlement UE 2016/679) et à la loi « Informatique et Libertés »
            modifiée.
          </p>

          <h2>1. Responsable du traitement</h2>
          <p>
            <Value v={L.companyName} todo="Dénomination sociale à compléter" /> (nom commercial ZD AUTO)
            {L.legalForm ? `, ${L.legalForm}` : ""}, dont le siège est situé{" "}
            {L.headOffice ? L.headOffice : hasAddress(st) ? formatAddress(st) : <Value v="" todo="adresse du siège à compléter" />}.
          </p>
          <p>
            Contact pour toute question relative à vos données : <Value v={contact} todo="adresse e-mail de contact à compléter" />
            {!contact ? (
              <>
                {" "}
                — en attendant, utilisez le <Link href="/contact">formulaire de contact</Link>.
              </>
            ) : null}
            . ZD AUTO n&apos;a pas désigné de délégué à la protection des données (désignation non obligatoire pour son activité).
          </p>

          <h2>2. Données traitées</h2>
          <ul>
            <li>
              <strong>Formulaire de contact</strong> : nom, adresse e-mail, numéro de téléphone (facultatif), message, véhicule
              concerné le cas échéant, date de la demande et de votre accord.
            </li>
            <li>
              <strong>Prévention des abus</strong> : une empreinte chiffrée et non réversible de votre adresse IP, utilisée uniquement
              pour limiter les envois répétés.
              {captcha ? " Lors de l'envoi du formulaire, une vérification anti-robot analyse des données techniques du navigateur." : ""}
            </li>
            <li>
              <strong>Données techniques de connexion</strong> : comme pour tout site, l&apos;hébergeur enregistre des journaux
              techniques (adresse IP, date, page demandée, navigateur) nécessaires à la sécurité et au bon fonctionnement.
            </li>
            {analytics ? (
              <li>
                <strong>Mesure d&apos;audience</strong> : pages consultées, site de provenance, type d&apos;appareil et pays, sous forme
                de statistiques anonymes. Aucun cookie n&apos;est déposé et aucune donnée ne permet de vous identifier.
              </li>
            ) : null}
          </ul>
          <p>Le site ne collecte aucune donnée sensible et ne procède à aucune prise de décision automatisée ni à aucun profilage.</p>

          <h2>3. Finalités, bases légales et durées de conservation</h2>
          <div className="legal-scroll" tabIndex={0} role="region" aria-label="Finalités, bases légales et durées de conservation">
            <table className="legal-table">
              <thead>
                <tr>
                  <th scope="col">Finalité</th>
                  <th scope="col">Base légale (RGPD, art. 6)</th>
                  <th scope="col">Durée de conservation</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Répondre à votre demande (information sur un véhicule, prise de contact{st.features.acceptSellOffers ? ", proposition de vente" : ""})</td>
                  <td>Votre consentement (case à cocher) et mesures précontractuelles prises à votre demande</td>
                  <td>{months} mois maximum après réception, puis suppression automatique</td>
                </tr>
                <tr>
                  <td>Prévenir les envois abusifs et les robots</td>
                  <td>Intérêt légitime de ZD AUTO à sécuriser son site</td>
                  <td>Le temps de la fenêtre de limitation, puis suppression lors de la purge périodique</td>
                </tr>
                <tr>
                  <td>Sécurité et fonctionnement technique du site</td>
                  <td>Intérêt légitime</td>
                  <td>Durée fixée par l&apos;hébergeur pour ses journaux techniques</td>
                </tr>
                {analytics ? (
                  <tr>
                    <td>Mesure d&apos;audience anonyme (améliorer le site)</td>
                    <td>Intérêt légitime ; dispensée de consentement (aucun cookie, aucune donnée identifiante)</td>
                    <td>Statistiques agrégées, sans identifiant personnel</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <p>
            Si une relation commerciale fait suite à votre demande (achat ou vente d&apos;un véhicule), les données nécessaires sont
            conservées pendant les durées imposées par la loi (notamment comptables et fiscales), en dehors du présent site.
          </p>

          <h2>4. Destinataires</h2>
          <p>
            Vos demandes sont accessibles uniquement aux personnes habilitées de ZD AUTO, depuis un espace d&apos;administration
            protégé. Elles ne sont ni vendues, ni louées, ni cédées. ZD AUTO fait appel aux prestataires techniques suivants, qui
            agissent sur ses instructions (sous-traitants au sens du RGPD) :
          </p>
          {processors.length ? (
            <div className="legal-scroll" tabIndex={0} role="region" aria-label="Prestataires techniques">
              <table className="legal-table">
                <thead>
                  <tr>
                    <th scope="col">Prestataire</th>
                    <th scope="col">Rôle</th>
                    <th scope="col">Données concernées</th>
                  </tr>
                </thead>
                <tbody>
                  {processors.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td>{p.role}</td>
                      <td>{p.data}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>
              L&apos;hébergeur du site : <Value v={L.hostName} todo="hébergeur à compléter" />.
            </p>
          )}

          <h2>5. Transferts hors de l&apos;Union européenne</h2>
          {outsideEu ? (
            <p>
              Certains prestataires cités ci-dessus sont établis aux États-Unis ou peuvent y traiter des données. Ces transferts sont
              encadrés par les garanties prévues aux articles 44 et suivants du RGPD : décision d&apos;adéquation de la Commission
              européenne (cadre de protection des données UE–États-Unis) pour les entreprises certifiées, ou clauses contractuelles
              types adoptées par la Commission. Vous pouvez obtenir des informations sur ces garanties en contactant ZD AUTO.
            </p>
          ) : (
            <p>En l&apos;état de la configuration du site, aucune donnée n&apos;est transférée hors de l&apos;Union européenne par ZD AUTO.</p>
          )}

          <h2 id="cookies">6. Cookies et traceurs</h2>
          <p>
            Le site public <strong>ne dépose aucun cookie publicitaire, de profilage ou de réseau social</strong>. C&apos;est
            pourquoi aucun bandeau de consentement ne vous est présenté : seuls des éléments strictement nécessaires ou exemptés de
            consentement sont utilisés (article 82 de la loi Informatique et Libertés, lignes directrices de la CNIL) :
          </p>
          <ul>
            <li>un stockage de session du navigateur, qui mémorise seulement que l&apos;introduction animée a déjà été vue ;</li>
            <li>un cookie technique de session, réservé à l&apos;espace d&apos;administration, indispensable à la connexion sécurisée ;</li>
            {captcha ? <li>la vérification anti-robot du formulaire, nécessaire à la sécurité du service que vous demandez ;</li> : null}
            {analytics ? (
              <li>
                la mesure d&apos;audience anonyme, qui fonctionne sans cookie et respecte le réglage « Ne pas suivre » (Do Not Track)
                de votre navigateur.
              </li>
            ) : null}
          </ul>
          {analytics ? (
            <>
              <p>Vous pouvez vous opposer à tout moment à la mesure d&apos;audience sur ce navigateur :</p>
              <AnalyticsOptOut />
            </>
          ) : null}
          <p>Si des cookies soumis à consentement devaient être ajoutés à l&apos;avenir, votre accord vous serait demandé au préalable.</p>

          <h2>7. Vos droits</h2>
          <p>Vous disposez, sur vos données, des droits suivants :</p>
          <ul>
            <li>droit d&apos;accès et droit de rectification ;</li>
            <li>droit à l&apos;effacement et droit à la limitation du traitement ;</li>
            <li>droit d&apos;opposition, notamment aux traitements fondés sur l&apos;intérêt légitime ;</li>
            <li>droit à la portabilité des données que vous avez fournies ;</li>
            <li>droit de retirer votre consentement à tout moment, sans remettre en cause les traitements déjà effectués ;</li>
            <li>droit de définir des directives relatives au sort de vos données après votre décès.</li>
          </ul>
          <p>
            Pour les exercer, contactez ZD AUTO {contact ? `à l'adresse ${contact}` : "via le formulaire de contact"}. Une réponse vous
            sera apportée dans un délai d&apos;un mois (prolongeable de deux mois si la demande est complexe). En cas de doute
            raisonnable sur votre identité, un justificatif pourra vous être demandé.
          </p>
          <p>
            Si vous estimez, après avoir contacté ZD AUTO, que vos droits ne sont pas respectés, vous pouvez introduire une
            réclamation auprès de la CNIL : 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07 —{" "}
            <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">
              cnil.fr/fr/plaintes
            </a>
            .
          </p>

          <h2>8. Sécurité</h2>
          <p>
            Les échanges avec le site sont chiffrés (HTTPS, HSTS). Les demandes sont stockées dans une base de données à accès
            restreint ; l&apos;administration est protégée par mot de passe haché, limitation des tentatives de connexion et sessions
            sécurisées. Les photos envoyées sont débarrassées de leurs métadonnées (dont la localisation GPS).
          </p>

          <h2>9. Mineurs</h2>
          <p>
            Le site s&apos;adresse à des personnes majeures. Si vous avez moins de 15 ans, merci de ne pas transmettre de données
            personnelles sans l&apos;accord de votre représentant légal.
          </p>

          <h2>10. Modification de la politique</h2>
          <p>
            Cette politique peut évoluer, notamment en cas d&apos;ajout d&apos;un service sur le site. La date de dernière mise à jour
            figure en haut de page. Voir aussi les <Link href="/mentions-legales">mentions légales</Link> et les{" "}
            <Link href="/conditions-generales-utilisation">conditions générales d&apos;utilisation</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
