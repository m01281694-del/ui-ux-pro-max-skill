import type { Metadata } from "next";
import { social } from "@/lib/seo";
import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import { Value } from "@/components/site/Todo";
import { getDb } from "@/lib/db";
import { formatAddress, getSettings, hasAddress, missingLegalFields } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales du site DZ AUTO : éditeur, hébergeur, propriété intellectuelle.",
  alternates: { canonical: "/mentions-legales" },
  ...social("/mentions-legales", "Mentions légales | DZ AUTO", "Mentions légales du site DZ AUTO : éditeur, hébergeur, propriété intellectuelle et crédits photo."),
};

export default async function LegalPage() {
  const st = await getSettings(await getDb());
  const L = st.legal;
  const missing = missingLegalFields(st);
  return (
    <>
      <PageHero crumbs={[{ label: "Mentions légales" }]} title="Mentions légales" />
      <section className="section--tight" style={{ paddingTop: 0 }}>
        <div className="container prose">
          {missing.length ? (
            <div className="todo-block" role="note">
              <strong>Informations en cours de complétion.</strong> Certaines mentions obligatoires n&apos;ont pas encore été
              fournies par l&apos;éditeur du site : {missing.join(", ")}. Elles sont signalées ci-dessous.
            </div>
          ) : null}

          <h2>Éditeur du site</h2>
          <dl>
            <dt>Nom commercial</dt>
            <dd>DZ AUTO</dd>
            <dt>Dénomination sociale</dt>
            <dd>
              <Value v={L.companyName} />
            </dd>
            <dt>Forme juridique</dt>
            <dd>
              <Value v={L.legalForm} />
            </dd>
            {L.capital ? (
              <>
                <dt>Capital social</dt>
                <dd>{L.capital}</dd>
              </>
            ) : null}
            <dt>SIREN / SIRET</dt>
            <dd>
              <Value v={L.siren} />
            </dd>
            <dt>Immatriculation</dt>
            <dd>
              <Value v={L.rcs} />
            </dd>
            {L.vatNumber ? (
              <>
                <dt>N° TVA intracommunautaire</dt>
                <dd>{L.vatNumber}</dd>
              </>
            ) : null}
            <dt>Siège</dt>
            <dd>
              <Value v={L.headOffice || (hasAddress(st) ? formatAddress(st) : "")} />
            </dd>
            <dt>Contact</dt>
            <dd>
              {st.contact.email || st.contact.phone ? (
                [st.contact.email, st.contact.phone].filter(Boolean).join(" · ")
              ) : (
                <Link href="/contact">Formulaire de contact</Link>
              )}
            </dd>
            <dt>Directeur de la publication</dt>
            <dd>
              <Value v={L.publicationDirector} />
            </dd>
          </dl>

          <h2>Hébergement</h2>
          <dl>
            <dt>Hébergeur</dt>
            <dd>
              <Value v={L.hostName} />
            </dd>
            <dt>Adresse</dt>
            <dd>
              <Value v={L.hostAddress} />
            </dd>
            {L.hostContact ? (
              <>
                <dt>Contact</dt>
                <dd>{L.hostContact}</dd>
              </>
            ) : null}
          </dl>

          <h2>Activité</h2>
          <p>Achat et revente de véhicules automobiles, à Marseille et dans ses environs.</p>
          {L.mediator ? (
            <>
              <h2>Médiation de la consommation</h2>
              <p style={{ whiteSpace: "pre-line" }}>{L.mediator}</p>
            </>
          ) : null}

          <h2>Informations sur les véhicules</h2>
          <p>
            Les informations publiées sur les fiches véhicules (caractéristiques, kilométrage, prix, disponibilité) sont fournies à
            titre indicatif et peuvent évoluer. Elles ne constituent pas une offre contractuelle : seule la confirmation écrite de
            DZ AUTO fait foi.
          </p>
          <p>
            Les photographies d&apos;ambiance des pages d&apos;accueil et de présentation sont des photos d&apos;illustration : elles ne
            représentent aucun véhicule à vendre. Seules les photos des fiches véhicules montrent les véhicules proposés.
          </p>

          <h2>Propriété intellectuelle</h2>
          <p>
            Les contenus du site (textes, photographies des véhicules, logo, mise en page) sont protégés. Toute reproduction sans
            autorisation est interdite. Les polices Archivo et Inter sont utilisées sous licence SIL Open Font License.
          </p>
          <p>
            Photos d&apos;illustration : banque d&apos;images Pexels, utilisées selon la{" "}
            <a href="https://www.pexels.com/fr-fr/license/" target="_blank" rel="noopener noreferrer">
              licence Pexels
            </a>{" "}
            — photos n°{" "}
            {[14487132, 24201391, 5214421, 35241829, 28986832, 40266504, 6873190, 261985, 32644774, 38570].map((id, i) => (
              <span key={id}>
                {i ? ", " : ""}
                <a href={`https://www.pexels.com/photo/${id}/`} target="_blank" rel="noopener noreferrer">
                  {id}
                </a>
              </span>
            ))}
            .
          </p>

          <h2>Données personnelles</h2>
          <p>
            Le traitement des données transmises via les formulaires est décrit dans la{" "}
            <Link href="/politique-de-confidentialite">politique de confidentialité</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
